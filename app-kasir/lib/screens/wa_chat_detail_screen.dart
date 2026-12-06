import 'dart:async';

import 'package:flutter/material.dart';

import '../services/api_client.dart';
import '../services/auth_store.dart';

/// Ruang chat satu kontak WhatsApp (riwayat pesan teks + kirim balasan).
class WaChatDetailScreen extends StatefulWidget {
  final String chatJid;
  final String senderName;
  final String avatarUrl;
  final ApiClient? apiClient;

  const WaChatDetailScreen({
    super.key,
    required this.chatJid,
    required this.senderName,
    this.avatarUrl = '',
    this.apiClient,
  });

  @override
  State<WaChatDetailScreen> createState() => _WaChatDetailScreenState();
}

class _WaChatDetailScreenState extends State<WaChatDetailScreen> {
  late ApiClient _api;
  final _authStore = AuthStore();
  final _textCtrl = TextEditingController();
  Timer? _pollTimer;

  List<Map<String, dynamic>> _messages = [];
  int _lastReadMsgId = 0;
  bool _loading = true;
  bool _sending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = widget.apiClient ?? ApiClient();
    _load();
    _pollTimer = Timer.periodic(const Duration(seconds: 6), (_) => _load(silent: true));
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _textCtrl.dispose();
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
      if (token == null || token.isEmpty) return;
      final resp = await _api.fetchWaMessages(token: token, jid: widget.chatJid);
      if (!mounted) return;
      setState(() {
        _messages = resp.items;
        _lastReadMsgId = resp.lastReadMsgId;
        _loading = false;
        _error = null;
      });
    } catch (e) {
      if (!mounted || silent) return;
      setState(() {
        _loading = false;
        _error = e.toString();
      });
    }
  }

  Future<void> _send() async {
    final text = _textCtrl.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      final token = await _authStore.read();
      if (token == null || token.isEmpty) return;
      await _api.sendWaMessage(token: token, jid: widget.chatJid, text: text);
      _textCtrl.clear();
      await _load(silent: true);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Gagal mengirim pesan: $e')),
      );
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  String _displayTitle() {
    if (widget.senderName.trim().isNotEmpty) return widget.senderName.trim();
    return _formatPhone(widget.chatJid);
  }

  String _formatPhone(String jid) {
    final user = jid.split('@').first;
    if (user.startsWith('62') && user.length >= 10) {
      return '+62 ${user.substring(2)}';
    }
    return user;
  }

  String _formatMessageTime(dynamic raw) {
    final dt = DateTime.tryParse('${raw ?? ''}');
    if (dt == null) return '';
    final local = dt.toLocal();
    final hh = local.hour.toString().padLeft(2, '0');
    final mm = local.minute.toString().padLeft(2, '0');
    return '$hh:$mm';
  }

  Widget _buildHeaderAvatar(ColorScheme scheme) {
    final title = _displayTitle();
    final initial = title.isNotEmpty ? title[0].toUpperCase() : '?';
    final fallback = CircleAvatar(
      radius: 18,
      backgroundColor: scheme.primaryContainer,
      child: Text(
        initial,
        style: TextStyle(
          color: scheme.onPrimaryContainer,
          fontWeight: FontWeight.w700,
          fontSize: 14,
        ),
      ),
    );
    final url = widget.avatarUrl.trim();
    if (url.isEmpty) return fallback;
    return ClipOval(
      child: Image.network(
        url,
        width: 36,
        height: 36,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => fallback,
      ),
    );
  }

  /// Indeks pesan masuk pertama yang belum dibaca, atau -1.
  int get _firstUnreadIndex {
    for (var i = 0; i < _messages.length; i++) {
      final m = _messages[i];
      final id = m['id'];
      final idNum = id is int ? id : int.tryParse('$id') ?? 0;
      if (m['direction'] == 'in' && idNum > _lastReadMsgId) return i;
    }
    return -1;
  }

  int get _unreadCount {
    var n = 0;
    for (final m in _messages) {
      final id = m['id'];
      final idNum = id is int ? id : int.tryParse('$id') ?? 0;
      if (m['direction'] == 'in' && idNum > _lastReadMsgId) n++;
    }
    return n;
  }

  Widget _unreadDivider(int count, ColorScheme scheme) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          Expanded(
            child: Divider(
              color: Colors.black.withValues(alpha: 0.25),
              thickness: 1,
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.35),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '$count unread message${count == 1 ? '' : 's'}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          Expanded(
            child: Divider(
              color: Colors.black.withValues(alpha: 0.25),
              thickness: 1,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final chatBg = isDark ? const Color(0xFF0B141A) : const Color(0xFFEFEAE2);
    final outBubble = isDark ? const Color(0xFF005C4B) : const Color(0xFFD9FDD3);
    final inBubble = isDark ? const Color(0xFF202C33) : Colors.white;
    final bubbleText = isDark ? const Color(0xFFE9EDEF) : const Color(0xFF111B21);
    final timeColor = isDark ? const Color(0xFF8696A0) : const Color(0xFF667781);

    return Scaffold(
      backgroundColor: chatBg,
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            _buildHeaderAvatar(scheme),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _displayTitle(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    _formatPhone(widget.chatJid),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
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
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(child: Text(_error!))
                    : _messages.isEmpty
                        ? const Center(child: Text('Belum ada pesan.'))
                        : Builder(
                            builder: (context) {
                              // Bubble melebar sesuai isi: shrink-to-fit,
                              // dibatasi 78% lebar layar supaya pesan
                              // panjang tetap terbaca dan membungkus.
                              final maxBubble =
                                  MediaQuery.of(context).size.width * 0.78;
                              final unread = _unreadCount;
                              final dividerIndex = _firstUnreadIndex;
                              // Urutan tampil lama→baru, lalu dirender terbalik
                              // (reverse: true) supaya offset 0 = pesan terbaru:
                              // buka room selalu mentok di paling bawah.
                              final entries = <Object>[];
                              for (var i = 0; i < _messages.length; i++) {
                                if (i == dividerIndex) entries.add(unread);
                                entries.add(_messages[i]);
                              }
                              return ListView.builder(
                                reverse: true,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 12,
                                ),
                                itemCount: entries.length,
                                itemBuilder: (context, index) {
                                  final entry =
                                      entries[entries.length - 1 - index];
                                  if (entry is int) {
                                    return _unreadDivider(entry, scheme);
                                  }
                                  final msg = entry as Map<String, dynamic>;
                                  final isOut = msg['direction'] == 'out';
                                  final body = '${msg['body'] ?? ''}';
                                  final time = _formatMessageTime(
                                    msg['created_at'],
                                  );
                                  return Align(
                                    alignment: isOut
                                        ? Alignment.centerRight
                                        : Alignment.centerLeft,
                                    child: Container(
                                      margin: const EdgeInsets.symmetric(
                                        vertical: 3,
                                      ),
                                      padding: const EdgeInsets.fromLTRB(
                                        12,
                                        8,
                                        12,
                                        6,
                                      ),
                                      constraints: BoxConstraints(
                                        maxWidth: maxBubble,
                                      ),
                                      decoration: BoxDecoration(
                                        color: isOut ? outBubble : inBubble,
                                        borderRadius: BorderRadius.only(
                                          topLeft: const Radius.circular(14),
                                          topRight: const Radius.circular(14),
                                          bottomLeft: Radius.circular(isOut ? 14 : 4),
                                          bottomRight: Radius.circular(isOut ? 4 : 14),
                                        ),
                                        boxShadow: [
                                          BoxShadow(
                                            color: Colors.black.withValues(alpha: 0.05),
                                            blurRadius: 2,
                                            offset: const Offset(0, 1),
                                          ),
                                        ],
                                      ),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.end,
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text(
                                            body,
                                            style: TextStyle(
                                              color: bubbleText,
                                              fontSize: 15,
                                              height: 1.32,
                                            ),
                                          ),
                                          if (time.isNotEmpty) ...[
                                            const SizedBox(height: 3),
                                            Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Text(
                                                  time,
                                                  style: TextStyle(
                                                    color: timeColor,
                                                    fontSize: 11,
                                                  ),
                                                ),
                                                if (isOut) ...[
                                                  const SizedBox(width: 3),
                                                  Icon(
                                                    Icons.done_all,
                                                    size: 14,
                                                    color: timeColor,
                                                  ),
                                                ],
                                              ],
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              );
                            },
                          ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 6, 10, 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: Container(
                      decoration: BoxDecoration(
                        color: inBubble,
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 3,
                            offset: const Offset(0, 1),
                          ),
                        ],
                      ),
                      child: TextField(
                        controller: _textCtrl,
                        minLines: 1,
                        maxLines: 4,
                        textInputAction: TextInputAction.send,
                        onSubmitted: (_) => _send(),
                        decoration: const InputDecoration(
                          hintText: 'Ketik pesan...',
                          border: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 11,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  CircleAvatar(
                    radius: 23,
                    backgroundColor: const Color(0xFF00A884),
                    child: IconButton(
                      onPressed: _sending ? null : _send,
                      icon: const Icon(Icons.send, color: Colors.white, size: 20),
                      tooltip: 'Kirim',
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
