import 'dart:async';

import 'package:flutter/material.dart';

import '../services/api_client.dart';
import '../services/auth_store.dart';
import '../utils/relative_time.dart';
import 'login_screen.dart';

/// Layar Kritik & Saran: menu paling dikeluhkan + daftar kritik terbaru.
class CritiquesScreen extends StatefulWidget {
  final ApiClient? apiClient;
  const CritiquesScreen({super.key, this.apiClient});

  @override
  State<CritiquesScreen> createState() => _CritiquesScreenState();
}

class _CritiquesScreenState extends State<CritiquesScreen> {
  late ApiClient _api;
  final _authStore = AuthStore();

  List<Map<String, dynamic>> _stats = [];
  List<Map<String, dynamic>> _critiques = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = widget.apiClient ?? ApiClient();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final token = await _authStore.read() ?? '';
      final results = await Future.wait([
        _api.fetchMenuStats(token: token),
        _api.fetchCritiques(token: token),
      ]);
      final stats = results[0].cast<Map<String, dynamic>>();
      final critiques = results[1].cast<Map<String, dynamic>>();
      // Safety: urutkan ulang count DESC (API sudah urut, ini cadangan).
      stats.sort(
        (a, b) => (b['count'] as int? ?? 0).compareTo(a['count'] as int? ?? 0),
      );
      if (!mounted) return;
      setState(() {
        _stats = stats;
        _critiques = critiques;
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
        _error = 'Gagal memuat kritik & saran. Ketuk untuk coba lagi.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Kritik & Saran'),
        actions: [
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh_rounded),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: scheme.primary,
        backgroundColor: scheme.surfaceContainerLowest,
        child: _buildBody(scheme, text),
      ),
    );
  }

  /// Bungkus state non-daftar agar tetap bisa di-scroll — hindari overflow
  /// vertikal saat landscape / layar pendek.
  Widget _scrollState(Widget child) {
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: constraints.maxHeight),
          child: Center(child: child),
        ),
      ),
    );
  }

  Widget _buildBody(ColorScheme scheme, TextTheme text) {
    if (_loading) {
      return _scrollState(
        Column(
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
              'Memuat kritik & saran…',
              style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
            ),
          ],
        ),
      );
    }
    if (_error != null) {
      return _scrollState(
        Padding(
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
                _error!,
                key: const ValueKey('error_message'),
                textAlign: TextAlign.center,
                style: text.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 18),
              OutlinedButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: const Text('Coba lagi'),
              ),
            ],
          ),
        ),
      );
    }
    if (_critiques.isEmpty && _stats.isEmpty) {
      return _scrollState(
        Padding(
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
                  Icons.feedback_outlined,
                  size: 32,
                  color: scheme.onTertiaryContainer,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Belum ada kritik',
                style: text.titleMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 6),
              Text(
                'Kritik & saran dari pelanggan akan muncul di sini.',
                textAlign: TextAlign.center,
                style: text.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 18),
              OutlinedButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: const Text('Muat ulang'),
              ),
            ],
          ),
        ),
      );
    }

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _statsSection(scheme, text),
            const SizedBox(height: 20),
            Text('Kritik terbaru', style: text.titleMedium),
            const SizedBox(height: 10),
            if (_critiques.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Icon(
                        Icons.inbox_outlined,
                        color: scheme.onSurfaceVariant,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Belum ada kritik.',
                          style: text.bodyMedium?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else
              ..._critiques.map(
                (c) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: _CritiqueCard(
                    item: c,
                    scheme: scheme,
                    text: text,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _statsSection(ColorScheme scheme, TextTheme text) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.trending_up_rounded,
                  size: 20,
                  color: scheme.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Menu paling dikeluhkan',
                    style: text.titleMedium,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (_stats.isEmpty)
              Text(
                'Belum ada data keluhan per menu.',
                style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
              )
            else
              ..._stats.asMap().entries.map((entry) {
                final i = entry.key;
                final stat = entry.value;
                final name = stat['menu_name'] as String? ?? '-';
                final count = stat['count'] as int? ?? 0;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Container(
                        width: 24,
                        height: 24,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: i == 0
                              ? scheme.primary
                              : scheme.surfaceContainerHighest,
                          shape: BoxShape.circle,
                        ),
                        child: Text(
                          '${i + 1}',
                          style: text.labelSmall?.copyWith(
                            color: i == 0
                                ? scheme.onPrimary
                                : scheme.onSurfaceVariant,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          name,
                          overflow: TextOverflow.ellipsis,
                          style: text.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.errorContainer,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '$count',
                          style: text.labelSmall?.copyWith(
                            color: scheme.onErrorContainer,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

/// Kartu satu kritik: nama, kunjungan, menu, isi, waktu kirim.
class _CritiqueCard extends StatelessWidget {
  final Map<String, dynamic> item;
  final ColorScheme scheme;
  final TextTheme text;

  const _CritiqueCard({
    required this.item,
    required this.scheme,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    final name = item['name'] as String? ?? '-';
    final visitedDate = item['visited_date'] as String? ?? '';
    final visitedTime = item['visited_time'] as String? ?? '';
    // Kontrak baru: `menu_names` daftar string; `menu_name` sudah dihapus API.
    final rawMenus = item['menu_names'];
    final menus = rawMenus is List
        ? rawMenus.whereType<String>().where((s) => s.trim().isNotEmpty).toList()
        : const <String>[];
    final menu = menus.isEmpty ? '-' : menus.join(', ');
    final content = item['content'] as String? ?? '';
    final createdAt = DateTime.tryParse(item['created_at'] as String? ?? '');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    name,
                    style: text.titleMedium?.copyWith(fontSize: 16),
                  ),
                ),
                if (createdAt != null)
                  Text(
                    relativeTime(createdAt),
                    style: text.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  Icons.calendar_today_rounded,
                  size: 14,
                  color: scheme.onSurfaceVariant,
                ),
                const SizedBox(width: 6),
                Text(
                  '$visitedDate $visitedTime'.trim(),
                  style: text.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                if (menu.isNotEmpty) ...[
                  const SizedBox(width: 12),
                  Icon(
                    Icons.restaurant_rounded,
                    size: 14,
                    color: scheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      menu,
                      overflow: TextOverflow.ellipsis,
                      style: text.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 10),
            Text(
              content,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: text.bodyMedium,
            ),
          ],
        ),
      ),
    );
  }
}
