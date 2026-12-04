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
        chats = await _api.fetchWaChats(token: token);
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

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Text(_connected && _phone.isNotEmpty ? 'Chat WA ($_phone)' : 'Chat WhatsApp'),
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
        separatorBuilder: (_, _) => const Divider(height: 1),
        itemBuilder: (context, index) {
          final chat = _chats[index];
          final jid = '${chat['chat_jid'] ?? ''}';
          final name = '${chat['sender_name'] ?? ''}'.trim();
          final title = name.isNotEmpty ? name : jid.split('@').first;
          final lastBody = '${chat['last_body'] ?? ''}';
          final lastAt = DateTime.tryParse('${chat['last_at'] ?? ''}');
          final rel = lastAt != null ? relativeTime(lastAt.toLocal()) : '';
          return ListTile(
            leading: CircleAvatar(
              backgroundColor: scheme.primaryContainer,
              child: Text(
                title.isNotEmpty ? title[0].toUpperCase() : '?',
                style: TextStyle(color: scheme.onPrimaryContainer),
              ),
            ),
            title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
            subtitle: Text(
              lastBody,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            trailing: rel.isNotEmpty
                ? Text(rel, style: Theme.of(context).textTheme.bodySmall)
                : null,
            onTap: () async {
              await Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => WaChatDetailScreen(
                    chatJid: jid,
                    senderName: title,
                    apiClient: _api,
                  ),
                ),
              );
              _load(silent: true);
            },
          );
        },
      ),
    );
  }
}
