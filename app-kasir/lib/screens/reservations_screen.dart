import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../models/reservation.dart';
import '../services/api_client.dart';
import '../services/auth_store.dart';
import '../utils/date_format.dart';
import '../widgets/brand_mark.dart';
import 'login_screen.dart';
import 'wa_chat_detail_screen.dart';

/// Layar utama APK kasir — daftar reservasi dengan filter, refresh, logout.
class ReservationsScreen extends StatefulWidget {
  final ApiClient? apiClient;
  const ReservationsScreen({super.key, this.apiClient});

  @override
  State<ReservationsScreen> createState() => _ReservationsScreenState();
}

class _ReservationsScreenState extends State<ReservationsScreen> {
  late ApiClient _api;
  final _authStore = AuthStore();
  List<Map<String, dynamic>> _items = [];
  String? _error;
  bool _loading = true;
  Timer? _refreshTimer;
  final _scrollController = ScrollController();
  String _filter = 'Hari ini'; // 'Hari ini' | 'Semua'
  String? _selectedDate; // YYYY-MM-DD saat filter == 'Semua'
  final Set<int> _acceptingIds = {};

  @override
  void initState() {
    super.initState();
    _api = widget.apiClient ?? ApiClient();
    _load();
    _refreshTimer = Timer.periodic(const Duration(seconds: 60), (_) {
      if (mounted) _loadSilent();
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    await _fetch();
  }

  Future<void> _loadSilent() async {
    await _fetch();
  }

  Future<void> _fetch() async {
    try {
      final date = _filter == 'Hari ini' ? _todayIso() : _selectedDate;
      final list = await _api.fetchReservations(
        token: await _authStore.read() ?? '',
        date: date,
      );
      if (!mounted) return;
      final mapped = list.map((r) => _toMap(r)).toList();
      setState(() {
        _items = _filter == 'Hari ini'
            ? _sortToday(mapped)
            : _sortAll(mapped);
        _error = null;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      if (e is ApiException && e.statusCode == 401) {
        await _authStore.clear();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
        );
        return;
      }
      setState(() {
        _error = 'Gagal memuat reservasi. Ketuk untuk coba lagi.';
        _loading = false;
      });
    }
  }

  List<Map<String, dynamic>> _sortToday(List<Map<String, dynamic>> items) {
    final pending = <Map<String, dynamic>>[];
    final ready = <Map<String, dynamic>>[];
    for (final item in items) {
      if ((item['status'] as String? ?? 'new') == 'new') {
        pending.add(item);
      } else {
        ready.add(item);
      }
    }
    return [...pending, ...ready];
  }

  List<Map<String, dynamic>> _sortAll(List<Map<String, dynamic>> items) {
    final sorted = List<Map<String, dynamic>>.from(items);
    sorted.sort((a, b) {
      final dateCmp = '${b['reserved_date'] ?? ''}'.compareTo(
        '${a['reserved_date'] ?? ''}',
      );
      if (dateCmp != 0) return dateCmp;
      final timeCmp = '${a['reserved_time'] ?? ''}'.compareTo(
        '${b['reserved_time'] ?? ''}',
      );
      if (timeCmp != 0) return timeCmp;
      return (a['id'] as int? ?? 0).compareTo(b['id'] as int? ?? 0);
    });
    return sorted;
  }

  String _isoDate(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  String _todayIso() => _isoDate(DateTime.now());

  Future<void> _setFilter(String filter) async {
    setState(() {
      _filter = filter;
      if (filter == 'Hari ini') _selectedDate = null;
    });
    await _load();
  }

  Future<void> _pickDate() async {
    final initial =
        _selectedDate != null ? DateTime.tryParse(_selectedDate!) : null;
    final picked = await showDatePicker(
      context: context,
      initialDate: initial ?? DateTime.now(),
      firstDate: DateTime(2024),
      lastDate: DateTime(2030),
    );
    if (picked == null || !mounted) return;
    setState(() => _selectedDate = _isoDate(picked));
    await _load();
  }

  Future<void> _clearDate() async {
    setState(() => _selectedDate = null);
    await _load();
  }

  int? _parseMinutes(String time) {
    final parts = time.trim().split(':');
    if (parts.length < 2) return null;
    final h = int.tryParse(parts[0]);
    final m = int.tryParse(parts[1]);
    if (h == null || m == null) return null;
    return h * 60 + m;
  }

  bool _hasConflict(Map<String, dynamic> target) {
    final status = '${target['status'] ?? 'new'}';
    if (status != 'new' && status != 'confirmed') return false;
    final area = '${target['area'] ?? ''}'.trim();
    final date = '${target['reserved_date'] ?? ''}'.trim();
    final mins = _parseMinutes('${target['reserved_time'] ?? ''}');
    if (area.isEmpty || date.isEmpty || mins == null) return false;

    for (final other in _items) {
      if (other['id'] == target['id']) continue;
      final oStatus = '${other['status'] ?? 'new'}';
      if (oStatus != 'new' && oStatus != 'confirmed') continue;
      if ('${other['area'] ?? ''}'.trim() != area) continue;
      if ('${other['reserved_date'] ?? ''}'.trim() != date) continue;
      final oMins = _parseMinutes('${other['reserved_time'] ?? ''}');
      if (oMins != null && (mins - oMins).abs() < 180) return true;
    }
    return false;
  }

  String? _phoneToChatJid(String raw) {
    final digits = raw.replaceAll(RegExp(r'\D'), '');
    if (digits.isEmpty) return null;
    final normalized = digits.startsWith('0')
        ? '62${digits.substring(1)}'
        : digits.startsWith('8')
        ? '62$digits'
        : digits;
    return '$normalized@s.whatsapp.net';
  }

  void _openChat(Map<String, dynamic> item) {
    final jid = _phoneToChatJid('${item['phone'] ?? ''}');
    if (jid == null) return;
    final name = '${item['name'] ?? ''}'.trim();
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => WaChatDetailScreen(
          chatJid: jid,
          senderName: name.isEmpty ? jid : name,
          apiClient: _api,
        ),
      ),
    );
  }

  Uri? _buildCancelWaUri(Map<String, dynamic> item) {
    final digits = '${item['phone'] ?? ''}'.replaceAll(RegExp(r'\D'), '');
    if (digits.isEmpty) return null;
    final normalized = digits.startsWith('0') ? '62${digits.substring(1)}' : digits;
    final name = '${item['name'] ?? ''}'.trim();
    final date = '${item['reserved_date'] ?? ''}'.trim();
    final time = '${item['reserved_time'] ?? ''}'.trim();
    final area = '${item['area'] ?? ''}'.trim();
    final msg =
        'Halo $name, mohon maaf reservasi Anda di Seasons Coffee pada $date pukul $time ($area) terpaksa kami batalkan karena keterbatasan tempat.';
    return Uri.https('wa.me', '/$normalized', {'text': msg});
  }

  Future<void> _confirmStatusAction(
    int id,
    Map<String, dynamic> item, {
    required String title,
    required String message,
    required String confirmLabel,
    required String nextStatus,
  }) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Tidak'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(confirmLabel),
          ),
        ],
      ),
    );
    if (ok == true) {
      await _updateStatus(id, nextStatus);
    }
  }

  Future<void> _confirmAccept(int id, Map<String, dynamic> item) {
    final name = '${item['name'] ?? 'tamu'}'.trim();
    return _confirmStatusAction(
      id,
      item,
      title: 'Konfirmasi reservasi?',
      message:
          'Reservasi atas nama $name akan dikonfirmasi dan pesan konfirmasi WA dikirim ke tamu.',
      confirmLabel: 'Ya, Konfirmasi',
      nextStatus: 'confirmed',
    );
  }

  Future<void> _confirmCancel(int id, Map<String, dynamic> item) {
    final name = '${item['name'] ?? 'tamu'}'.trim();
    return _confirmStatusAction(
      id,
      item,
      title: 'Batalkan reservasi?',
      message:
          'Reservasi atas nama $name akan dibatalkan dan pesan pembatalan WA dikirim ke tamu.',
      confirmLabel: 'Ya, Batalkan',
      nextStatus: 'cancelled',
    );
  }

  Future<void> _updateStatus(int id, String status) async {
    if (_acceptingIds.contains(id)) return;
    final targetItem = _items.firstWhere(
      (e) => e['id'] == id,
      orElse: () => <String, dynamic>{},
    );
    setState(() => _acceptingIds.add(id));
    try {
      final res = await _api.updateReservationStatus(
        token: await _authStore.read() ?? '',
        id: id,
        status: status,
      );
      if (!mounted) return;
      setState(() {
        _acceptingIds.remove(id);
        final updated = _items.map((item) {
          if (item['id'] == id) {
            return {...item, 'status': status};
          }
          return item;
        }).toList();
        _items = _filter == 'Hari ini' ? _sortToday(updated) : updated;
      });
      final waSent = res['wa_sent'];
      String message;
      SnackBarAction? action;
      if (status == 'confirmed') {
        message = waSent == true
            ? 'Tempat sudah disiapkan • WA terkirim'
            : 'Tempat sudah disiapkan';
      } else if (status == 'done') {
        message = 'Reservasi ditandai selesai';
      } else {
        message = waSent == true
            ? 'Reservasi dibatalkan • WA terkirim'
            : 'Reservasi dibatalkan (WA belum terkirim)';
        if (waSent != true) {
          final uri = _buildCancelWaUri(targetItem);
          if (uri != null) {
            action = SnackBarAction(
              label: 'Buka WA',
              onPressed: () {
                launchUrl(uri, mode: LaunchMode.externalApplication);
              },
            );
          }
        }
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(message), action: action),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _acceptingIds.remove(id));
      if (e is ApiException && e.statusCode == 401) {
        await _authStore.clear();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
        );
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Gagal memperbarui status reservasi')),
      );
    }
  }

  Map<String, dynamic> _toMap(Reservation r) => {
    'id': r.id,
    'name': r.name,
    'phone': r.phone,
    'party_size': r.partySize,
    'reserved_date': r.reservedDate,
    'reserved_time': r.reservedTime,
    'area': r.area,
    'note': r.note,
    'status': r.status,
    'created_at': r.createdAt,
  };

  Future<void> _logout() async {
    await _authStore.clear();
    if (!mounted) return;
    Navigator.of(
      context,
    ).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: _load,
          color: scheme.primary,
          backgroundColor: scheme.surfaceContainerLowest,
          child: CustomScrollView(
            controller: _scrollController,
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _header(scheme, text),
                      const SizedBox(height: 18),
                      if (_error == null && !_loading) ...[
                        _summary(scheme, text),
                        const SizedBox(height: 14),
                      ],
                      _filterBar(scheme, text),
                      const SizedBox(height: 8),
                    ],
                  ),
                ),
              ),
              ..._content(scheme, text),
            ],
          ),
        ),
      ),
    );
  }

  Widget _header(ColorScheme scheme, TextTheme text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const BrandMark(size: 30, radius: 9, withShadow: false),
                  const SizedBox(width: 8),
                  Flexible(
                    child: Text(
                      'SEASONS COFFEE',
                      overflow: TextOverflow.ellipsis,
                      style: text.labelSmall?.copyWith(
                        color: scheme.primary,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.6,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text('Reservasi', style: text.headlineMedium),
              const SizedBox(height: 2),
              Text(
                tanggalPanjang(DateTime.now()),
                style: text.bodySmall?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
          ),
        ),
        const SizedBox(width: 12),
        TextButton.icon(
          onPressed: _logout,
          style: TextButton.styleFrom(
            foregroundColor: scheme.onSurfaceVariant,
            backgroundColor: scheme.surfaceContainerLowest,
            side: BorderSide(color: scheme.outlineVariant),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            shape: const StadiumBorder(),
          ),
          icon: const Icon(Icons.logout_rounded, size: 18),
          label: const Text('Keluar'),
        ),
      ],
    );
  }

  Widget _summary(ColorScheme scheme, TextTheme text) {
    final totalTamu = _items.fold<int>(
      0,
      (sum, r) => sum + (r['party_size'] as int? ?? 0),
    );
    final label = _filter == 'Hari ini'
        ? 'Reservasi hari ini'
        : 'Semua reservasi';

    return Container(
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [scheme.primary, scheme.secondary],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: scheme.primary.withValues(alpha: 0.25),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: text.labelMedium?.copyWith(
                    color: scheme.onPrimary.withValues(alpha: 0.85),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  '${_items.length} reservasi',
                  style: text.headlineSmall?.copyWith(
                    color: scheme.onPrimary,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '$totalTamu tamu dijadwalkan',
                  style: text.bodySmall?.copyWith(
                    color: scheme.onPrimary.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
          Container(
            height: 54,
            width: 54,
            decoration: BoxDecoration(
              color: scheme.onPrimary.withValues(alpha: 0.15),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.event_seat_rounded,
              color: scheme.onPrimary,
              size: 26,
            ),
          ),
        ],
      ),
    );
  }

  Widget _filterBar(ColorScheme scheme, TextTheme text) {
    return Row(
      children: [
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _FilterChip(
                  label: 'Hari ini',
                  selected: _filter == 'Hari ini',
                  onTap: () => _setFilter('Hari ini'),
                  scheme: scheme,
                  text: text,
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Semua',
                  selected: _filter == 'Semua',
                  onTap: () => _setFilter('Semua'),
                  scheme: scheme,
                  text: text,
                ),
                if (_filter == 'Semua') ...[
                  const SizedBox(width: 8),
                  _DateFilterChip(
                    selectedDate: _selectedDate,
                    onPick: _pickDate,
                    onClear: _clearDate,
                    scheme: scheme,
                    text: text,
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(width: 8),
        IconButton(
          tooltip: 'Muat ulang',
          onPressed: _loading ? null : _load,
          style: IconButton.styleFrom(
            backgroundColor: scheme.surfaceContainerLowest,
            foregroundColor: scheme.onSurfaceVariant,
            side: BorderSide(color: scheme.outlineVariant),
          ),
          icon: const Icon(Icons.refresh_rounded, size: 20),
        ),
      ],
    );
  }

  List<Widget> _content(ColorScheme scheme, TextTheme text) {
    if (_loading) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: _LoadingState(text: text, scheme: scheme),
        ),
      ];
    }
    if (_error != null) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: _ErrorState(
            message: _error!,
            onRetry: _load,
            scheme: scheme,
            text: text,
          ),
        ),
      ];
    }
    if (_items.isEmpty) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: _EmptyState(
            filter: _filter,
            onRefresh: _load,
            scheme: scheme,
            text: text,
          ),
        ),
      ];
    }
    return [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
        sliver: SliverList.builder(
          itemCount: _items.length,
          itemBuilder: (context, index) {
            final item = _items[index];
            final id = item['id'] as int? ?? 0;
            final status = item['status'] as String? ?? 'new';
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _ReservationCard(
                reservation: item,
                scheme: scheme,
                text: text,
                conflict: _hasConflict(item),
                showAccept: _filter == 'Hari ini' && status == 'new',
                showCancel: _filter == 'Hari ini' && status == 'new',
                accepting: _acceptingIds.contains(id),
                onContact: _phoneToChatJid('${item['phone'] ?? ''}') != null
                    ? () => _openChat(item)
                    : null,
                onAccept: id > 0 ? () => _confirmAccept(id, item) : null,
                onCancel: id > 0 ? () => _confirmCancel(id, item) : null,
              ),
            );
          },
        ),
      ),
    ];
  }
}

/// Tombol filter berbentuk pil.
class _FilterChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;
  final ColorScheme scheme;
  final TextTheme text;

  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? scheme.primary : scheme.surfaceContainerLowest,
      shape: StadiumBorder(
        side: BorderSide(
          color: selected ? scheme.primary : scheme.outlineVariant,
        ),
      ),
      child: InkWell(
        customBorder: const StadiumBorder(),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          child: Text(
            label,
            style: text.labelLarge?.copyWith(
              color: selected ? scheme.onPrimary : scheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

/// Kartu satu reservasi.
class _DateFilterChip extends StatelessWidget {
  final String? selectedDate;
  final VoidCallback onPick;
  final VoidCallback onClear;
  final ColorScheme scheme;
  final TextTheme text;

  const _DateFilterChip({
    required this.selectedDate,
    required this.onPick,
    required this.onClear,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    final active = selectedDate != null;
    return Material(
      color: active ? scheme.secondaryContainer : scheme.surfaceContainerLowest,
      shape: StadiumBorder(
        side: BorderSide(
          color: active ? scheme.secondary : scheme.outlineVariant,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            onTap: onPick,
            borderRadius: BorderRadius.circular(100),
            child: Padding(
              padding: EdgeInsets.fromLTRB(12, 9, active ? 6 : 12, 9),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.calendar_today_rounded,
                    size: 15,
                    color: active
                        ? scheme.onSecondaryContainer
                        : scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    active ? tanggalPendek(selectedDate!) : 'Pilih tanggal',
                    style: text.labelLarge?.copyWith(
                      color: active
                          ? scheme.onSecondaryContainer
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (active)
            InkWell(
              onTap: onClear,
              borderRadius: BorderRadius.circular(100),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(2, 8, 10, 8),
                child: Icon(
                  Icons.close_rounded,
                  size: 16,
                  color: scheme.onSecondaryContainer,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ReservationCard extends StatelessWidget {
  final Map<String, dynamic> reservation;
  final ColorScheme scheme;
  final TextTheme text;
  final bool conflict;
  final bool showAccept;
  final bool showCancel;
  final bool accepting;
  final VoidCallback? onContact;
  final VoidCallback? onAccept;
  final VoidCallback? onCancel;

  const _ReservationCard({
    required this.reservation,
    required this.scheme,
    required this.text,
    this.conflict = false,
    this.showAccept = false,
    this.showCancel = false,
    this.accepting = false,
    this.onContact,
    this.onAccept,
    this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final name = reservation['name'] as String? ?? '-';
    final phone = reservation['phone'] as String? ?? '';
    final party = reservation['party_size'] as int? ?? 0;
    final date = reservation['reserved_date'] as String? ?? '';
    final time = reservation['reserved_time'] as String? ?? '';
    final area = reservation['area'] as String? ?? '';
    final note = reservation['note'] as String? ?? '';
    final status = reservation['status'] as String? ?? 'new';
    final created = reservation['created_at'] as DateTime? ?? DateTime.now();

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _InitialAvatar(name: name, scheme: scheme, text: text),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        style: text.titleMedium?.copyWith(fontSize: 17),
                      ),
                      const SizedBox(height: 3),
                      _PhoneLine(
                        phone: phone,
                        scheme: scheme,
                        text: text,
                        onCall: _callCustomer,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                _StatusBadge(status: status, scheme: scheme, text: text),
              ],
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: scheme.surfaceContainer,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _Info(
                          icon: Icons.calendar_today_rounded,
                          label: 'Tanggal',
                          value: tanggalPendek(date),
                          scheme: scheme,
                          text: text,
                        ),
                      ),
                      _InfoDivider(color: scheme.outlineVariant),
                      Expanded(
                        child: _Info(
                          icon: Icons.schedule_rounded,
                          label: 'Jam',
                          value: time,
                          scheme: scheme,
                          text: text,
                        ),
                      ),
                    ],
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Divider(color: scheme.outlineVariant),
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: _Info(
                          icon: Icons.groups_rounded,
                          label: 'Tamu',
                          value: '$party orang',
                          scheme: scheme,
                          text: text,
                        ),
                      ),
                      _InfoDivider(color: scheme.outlineVariant),
                      Expanded(
                        child: _Info(
                          icon: Icons.place_outlined,
                          label: 'Area',
                          value: area.isEmpty ? 'Belum diisi' : area,
                          scheme: scheme,
                          text: text,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            if (note.isNotEmpty) ...[
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    Icons.sticky_note_2_outlined,
                    size: 16,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      note,
                      style: text.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 10),
            if (conflict) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: scheme.errorContainer,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.warning_amber_rounded,
                      size: 16,
                      color: scheme.onErrorContainer,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      'Potensi bentrok',
                      style: text.labelMedium?.copyWith(
                        color: scheme.onErrorContainer,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
            ],
            Divider(color: scheme.outlineVariant),
            const SizedBox(height: 2),
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Masuk ${tanggalJamPendek(created)}',
                  style: text.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    letterSpacing: 0,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  alignment: WrapAlignment.end,
                  spacing: 6,
                  runSpacing: 6,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    TextButton.icon(
                      onPressed: onContact,
                      icon: const Icon(Icons.chat_rounded, size: 18),
                      label: const Text('Hubungi'),
                    ),
                    if (showCancel)
                      TextButton(
                        onPressed: accepting ? null : onCancel,
                        style: TextButton.styleFrom(
                          foregroundColor: scheme.error,
                        ),
                        child: const Text('Cancel'),
                      ),
                    if (showAccept)
                      FilledButton.icon(
                        onPressed: accepting ? null : onAccept,
                        icon: accepting
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.check_rounded, size: 18),
                        label: const Text('Accept'),
                      ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _callCustomer(String phone) async {
    final normalizedPhone = phone.trim();
    if (normalizedPhone.isEmpty) return;

    try {
      await launchUrl(Uri(scheme: 'tel', path: normalizedPhone));
    } catch (_) {
      // Perangkat tanpa aplikasi telepon — abaikan.
    }
  }
}

class _PhoneLine extends StatelessWidget {
  final String phone;
  final ColorScheme scheme;
  final TextTheme text;
  final Future<void> Function(String) onCall;

  const _PhoneLine({
    required this.phone,
    required this.scheme,
    required this.text,
    required this.onCall,
  });

  @override
  Widget build(BuildContext context) {
    if (phone.trim().isEmpty) {
      return Text(
        'Nomor telepon belum diisi',
        style: text.bodySmall?.copyWith(
          color: scheme.onSurfaceVariant,
          fontStyle: FontStyle.italic,
        ),
      );
    }
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: () => onCall(phone),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 2),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.phone_rounded, size: 14, color: scheme.secondary),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  phone,
                  overflow: TextOverflow.ellipsis,
                  style: text.bodySmall?.copyWith(
                    color: scheme.secondary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _InitialAvatar extends StatelessWidget {
  final String name;
  final ColorScheme scheme;
  final TextTheme text;

  const _InitialAvatar({
    required this.name,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    final trimmed = name.trim();
    final initial = trimmed.isEmpty ? '?' : trimmed[0].toUpperCase();
    return Container(
      height: 44,
      width: 44,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: scheme.primaryContainer,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        initial,
        style: text.titleMedium?.copyWith(
          color: scheme.onPrimaryContainer,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  final String status;
  final ColorScheme scheme;
  final TextTheme text;

  const _StatusBadge({
    required this.status,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    late final String label;
    late final Color background;
    late final Color foreground;

    switch (status.toLowerCase()) {
      case 'confirmed':
        label = 'Terkonfirmasi';
        background = scheme.tertiaryContainer;
        foreground = scheme.onTertiaryContainer;
      case 'cancelled':
        label = 'Dibatalkan';
        background = scheme.errorContainer;
        foreground = scheme.onErrorContainer;
      case 'done':
        label = 'Selesai';
        background = scheme.surfaceContainerHighest;
        foreground = scheme.onSurfaceVariant;
      default:
        label = 'Baru';
        background = scheme.primaryContainer;
        foreground = scheme.onPrimaryContainer;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: text.labelSmall?.copyWith(
          color: foreground,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _Info extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final ColorScheme scheme;
  final TextTheme text;

  const _Info({
    required this.icon,
    required this.label,
    required this.value,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, size: 13, color: scheme.onSurfaceVariant),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: text.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 3),
        Text(
          value,
          overflow: TextOverflow.ellipsis,
          style: text.bodyMedium?.copyWith(
            fontWeight: FontWeight.w700,
            height: 1.1,
          ),
        ),
      ],
    );
  }
}

class _InfoDivider extends StatelessWidget {
  final Color color;
  const _InfoDivider({required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 30,
      width: 1,
      margin: const EdgeInsets.symmetric(horizontal: 8),
      color: color,
    );
  }
}

class _LoadingState extends StatelessWidget {
  final TextTheme text;
  final ColorScheme scheme;
  const _LoadingState({required this.text, required this.scheme});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            height: 34,
            width: 34,
            child: CircularProgressIndicator(
              strokeWidth: 3,
              color: scheme.primary,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Memuat reservasi…',
            style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _ErrorState extends StatelessWidget {
  final String message;
  final Future<void> Function() onRetry;
  final ColorScheme scheme;
  final TextTheme text;

  const _ErrorState({
    required this.message,
    required this.onRetry,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(28, 24, 28, 40),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              height: 68,
              width: 68,
              decoration: BoxDecoration(
                color: scheme.errorContainer,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.cloud_off_rounded,
                size: 30,
                color: scheme.onErrorContainer,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              message,
              key: const ValueKey('error_message'),
              textAlign: TextAlign.center,
              style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 18),
            OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('Coba lagi'),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final String filter;
  final Future<void> Function() onRefresh;
  final ColorScheme scheme;
  final TextTheme text;

  const _EmptyState({
    required this.filter,
    required this.onRefresh,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    final isToday = filter == 'Hari ini';
    return Center(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(28, 24, 28, 40),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              height: 72,
              width: 72,
              decoration: BoxDecoration(
                color: scheme.tertiaryContainer,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.free_breakfast_rounded,
                size: 32,
                color: scheme.onTertiaryContainer,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Belum ada reservasi',
              style: text.titleMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 6),
            Text(
              isToday
                  ? 'Tidak ada reservasi untuk hari ini. Coba lihat semua reservasi.'
                  : 'Belum ada reservasi yang masuk.',
              textAlign: TextAlign.center,
              style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 18),
            OutlinedButton.icon(
              onPressed: onRefresh,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('Muat ulang'),
            ),
          ],
        ),
      ),
    );
  }
}
