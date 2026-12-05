import 'dart:async';

import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../services/api_client.dart';
import '../services/auth_store.dart';
import '../utils/relative_time.dart';
import 'login_screen.dart';
import 'wa_chat_detail_screen.dart';

/// Tab Chat WhatsApp: tampilkan QR pairing jika belum terhubung, atau daftar
/// percakapan aktif saat sudah tertaut.
class WaChatScreen extends StatefulWidget {
  final ApiClient? apiClient;
  const WaChatScreen({super.key, this.apiClient});

  @override
  State<WaChatScreen> createState() => _WaChatScreenState();
}

class _WaChatScreenState extends State<WaChatScreen> {
  late ApiClient _api;
  final _authStore = AuthStore();
  Timer? _pollTimer;

  bool _loading = true;
  bool _connected = false;
  String _phone = '';
  String _qrCode = '';
  String? _error;
  List<Map<String, dynamic>> _chats = [];

  @override
  void initState() {
    super.initState();
    _api = widget.apiClient ?? ApiClient();
    _load();
    _pollTimer = Timer.periodic(
      const Duration(seconds: 6),
      (_) => _load(silent: true),
    );
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final token = await _authStore.read();
      if (token == null || token.isEmpty) {
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => LoginScreen(apiClient: _api)),
        );
        return;
      }
      final status = await _api.fetchWaStatus(token: token);
      final connected = status['connected'] == true;
      final phone = '${status['phone'] ?? ''}';
      final qr = '${status['qr_code'] ?? ''}';
      List<Map<String, dynamic>> chats = [];
      if (connected) {
        chats = List<Map<String, dynamic>>.from(
          await _api.fetchWaChats(token: token),
        );
        chats.sort((a, b) {
          final ta = _parseChatTime(a) ?? DateTime.fromMillisecondsSinceEpoch(0);
          final tb = _parseChatTime(b) ?? DateTime.fromMillisecondsSinceEpoch(0);
          return tb.compareTo(ta);
        });
      }
      if (!mounted) return;
      setState(() {
        _connected = connected;
        _phone = phone;
        _qrCode = qr;
        _chats = chats;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (e) {
      if (e.statusCode == 401) {
        await _authStore.clear();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => LoginScreen(apiClient: _api)),
        );
        return;
      }
      if (!mounted || silent) return;
      setState(() {
        _loading = false;
        _error = e.message;
      });
    } catch (e) {
      if (!mounted || silent) return;
      setState(() {
        _loading = false;
        _error = e.toString();
      });
    }
  }

  Future<void> _logoutWa() async {
    try {
      final token = await _authStore.read();
      if (token == null || token.isEmpty) return;
      await _api.logoutWa(token: token);
      await _load();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Gagal memutuskan WA: $e')),
      );
    }
  }

  DateTime? _parseChatTime(Map<String, dynamic> chat) {
    final raw = '${chat['updated_at'] ?? chat['last_at'] ?? ''}'.trim();
    if (raw.isEmpty) return null;
    return DateTime.tryParse(raw);
  }

  String _formatChatTime(DateTime? dt) {
    if (dt == null) return '';
    final local = dt.toLocal();
    final now = DateTime.now();
    final isToday = local.year == now.year &&
        local.month == now.month &&
        local.day == now.day;
    if (isToday) {
      final hh = local.hour.toString().padLeft(2, '0');
      final mm = local.minute.toString().padLeft(2, '0');
      return '$hh:$mm';
    }
    final yesterday = now.subtract(const Duration(days: 1));
    if (local.year == yesterday.year &&
        local.month == yesterday.month &&
        local.day == yesterday.day) {
      return 'Kemarin';
    }
    return relativeTime(local);
  }

  String _formatPhoneFallback(String jid) {
    final user = jid.split('@').first;
    if (user.startsWith('62') && user.length >= 10) {
      return '+62 ${user.substring(2)}';
    }
    return user;
  }

  int _unreadCount(Map<String, dynamic> chat) {
    final raw = chat['unread_count'];
    if (raw is int) return raw;
    if (raw is num) return raw.toInt();
    return int.tryParse('${raw ?? 0}') ?? 0;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('WhatsApp'),
            if (_connected && _phone.isNotEmpty)
              Text(
                _formatPhoneFallback(_phone),
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _load,
            icon: const Icon(Icons.refresh),
            tooltip: 'Muat ulang',
          ),
          if (_connected)
            IconButton(
              onPressed: _logoutWa,
              icon: const Icon(Icons.link_off),
              tooltip: 'Putuskan WA',
            ),
        ],
      ),
      body: _buildBody(scheme),
    );
  }

  Widget _buildBody(ColorScheme scheme) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(_error!, textAlign: TextAlign.center),
              const SizedBox(height: 12),
              FilledButton(onPressed: _load, child: const Text('Coba lagi')),
            ],
          ),
        ),
      );
    }
    if (!_connected) {
      return Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_qrCode.isNotEmpty)
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: QrImageView(
                    data: _qrCode,
                    size: 220,
                  ),
                )
              else
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: CircularProgressIndicator(),
                ),
              const SizedBox(height: 16),
              Text(
                _qrCode.isNotEmpty
                    ? 'Scan QR dari WhatsApp HP cafe (Perangkat Tertaut)'
                    : 'Menyiapkan QR WhatsApp...',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh),
                label: const Text('Muat Ulang QR'),
              ),
            ],
          ),
        ),
      );
    }
    if (_chats.isEmpty) {
      return RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          children: const [
            SizedBox(height: 140),
            Center(child: Text('Belum ada pesan WhatsApp masuk.')),
          ],
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        itemCount: _chats.length,
        separatorBuilder: (_, _) => const Divider(height: 1, indent: 76),
        itemBuilder: (context, index) {
          final chat = _chats[index];
          final jid = '${chat['chat_jid'] ?? ''}';
          final name = '${chat['sender_name'] ?? ''}'.trim();
          final title = name.isNotEmpty ? name : _formatPhoneFallback(jid);
          final avatarUrl = '${chat['avatar_url'] ?? ''}'.trim();
          final lastBody = '${chat['last_body'] ?? ''}';
          final isOut = chat['last_direction'] == 'out';
          final unread = _unreadCount(chat);
          final hasUnread = unread > 0;
          final timeLabel = _formatChatTime(_parseChatTime(chat));
          const waGreen = Color(0xFF25D366);

          return InkWell(
            onTap: () async {
              await Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => WaChatDetailScreen(
                    chatJid: jid,
                    senderName: title,
                    avatarUrl: avatarUrl,
                    apiClient: _api,
                  ),
                ),
              );
              _load(silent: true);
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
              child: Row(
                children: [
                  _WaAvatar(name: title, avatarUrl: avatarUrl, radius: 25),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                  fontWeight: hasUnread ? FontWeight.w700 : FontWeight.w600,
                                ),
                              ),
                            ),
                            if (timeLabel.isNotEmpty) ...[
                              const SizedBox(width: 8),
                              Text(
                                timeLabel,
                                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: hasUnread ? waGreen : scheme.onSurfaceVariant,
                                  fontWeight: hasUnread ? FontWeight.w600 : FontWeight.w400,
                                ),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 3),
                        Row(
                          children: [
                            if (isOut) ...[
                              Icon(
                                Icons.done_all,
                                size: 16,
                                color: scheme.onSurfaceVariant,
                              ),
                              const SizedBox(width: 4),
                            ],
                            Expanded(
                              child: Text(
                                lastBody,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: hasUnread ? scheme.onSurface : scheme.onSurfaceVariant,
                                  fontWeight: hasUnread ? FontWeight.w500 : FontWeight.w400,
                                ),
                              ),
                            ),
                            if (hasUnread) ...[
                              const SizedBox(width: 8),
                              Container(
                                constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: const BoxDecoration(
                                  color: waGreen,
                                  shape: BoxShape.rectangle,
                                  borderRadius: BorderRadius.all(Radius.circular(11)),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  unread > 99 ? '99+' : '$unread',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _WaAvatar extends StatelessWidget {
  final String name;
  final String avatarUrl;
  final double radius;

  const _WaAvatar({
    required this.name,
    required this.avatarUrl,
    required this.radius,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final initial = name.trim().isNotEmpty ? name.trim()[0].toUpperCase() : '?';
    final size = radius * 2;
    final fallback = CircleAvatar(
      radius: radius,
      backgroundColor: scheme.primaryContainer,
      child: Text(
        initial,
        style: TextStyle(
          color: scheme.onPrimaryContainer,
          fontWeight: FontWeight.w700,
          fontSize: radius * 0.78,
        ),
      ),
    );
    if (avatarUrl.isEmpty) return fallback;
    return ClipOval(
      child: Image.network(
        avatarUrl,
        width: size,
        height: size,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => fallback,
      ),
    );
  }
}
