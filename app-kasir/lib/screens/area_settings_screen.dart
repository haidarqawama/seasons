import 'dart:convert';

import 'package:flutter/material.dart';

import '../services/api_client.dart';
import '../services/auth_store.dart';

/// Nama area resmi — harus sama persis dengan validasi backend
/// (`AreaNames` di `backend/internal/handler/area_status.go`).
const kAreaNames = <String>[
  'Indoor',
  'Outdoor',
  'Indoor Smoking',
  'Co-working Space',
];

/// State yang dikenali backend: tersedia / hampir penuh / penuh.
const kAreaStates = <String, String>{
  'available': 'Tersedia',
  'low': 'Hampir penuh',
  'full': 'Penuh',
};

/// Batas keterangan "hampir penuh" — sama dengan `areaNoteMaxRunes` backend.
const kAreaNoteMaxLength = 80;

/// Pilihan jumlah meja/kursi/area untuk keterangan "hampir penuh".
const kNoteMejaOptions = <int>[1, 2];
const kNoteKursiOptions = <int>[2, 4];
const kNoteAreaOptions = <int>[1, 2, 3, 4];

/// Susun keterangan dari pilihan terstruktur.
String buildAreaNote(int meja, int kursi, int area) =>
    '$meja meja $kursi kursi (tersedia $area area)';

int _pickOption(RegExp re, String text, List<int> allowed, int fallback) {
  final match = re.firstMatch(text);
  final value = match == null ? null : int.tryParse(match.group(1)!);
  return value != null && allowed.contains(value) ? value : fallback;
}

/// Satu baris status area di form.
class AreaFormValue {
  AreaFormValue({
    required this.state,
    this.note = '',
    this.meja = 1,
    this.kursi = 2,
    this.area = 1,
  });
  String state;
  String note;
  int meja;
  int kursi;
  int area;
}

/// Decode string JSON `area_status` jadi form values.
/// Selalu mengisi keempat area; data rusak/tidak dikenal jatuh ke `available`.
Map<String, AreaFormValue> parseAreaForm(String? raw) {
  final result = <String, AreaFormValue>{
    for (final name in kAreaNames) name: AreaFormValue(state: 'available'),
  };
  if (raw == null || raw.trim().isEmpty) return result;
  try {
    final decoded = jsonDecode(raw);
    if (decoded is! Map) return result;
    for (final name in kAreaNames) {
      final entry = decoded[name];
      if (entry is! Map) continue;
      final state = entry['state'];
      final note = entry['note'];
      final noteText = note is String ? note : '';
      result[name] = AreaFormValue(
        state: kAreaStates.containsKey(state) ? state as String : 'available',
        note: noteText,
        meja: _pickOption(
          RegExp(r'(\d+)\s*meja', caseSensitive: false),
          noteText,
          kNoteMejaOptions,
          1,
        ),
        kursi: _pickOption(
          RegExp(r'(\d+)\s*kursi', caseSensitive: false),
          noteText,
          kNoteKursiOptions,
          2,
        ),
        area: _pickOption(
          RegExp(r'(\d+)\s*area', caseSensitive: false),
          noteText,
          kNoteAreaOptions,
          1,
        ),
      );
    }
  } on FormatException {
    // JSON rusak — biarkan default tersedia semua.
  }
  return result;
}

/// Encode form values jadi string JSON `area_status` untuk dikirim ke backend.
/// Note hanya disertakan saat state `low` (diabaikan backend untuk state lain).
String encodeAreaForm(Map<String, AreaFormValue> values) {
  final payload = <String, dynamic>{
    for (final name in kAreaNames)
      name: {
        'state': values[name]?.state ?? 'available',
        if ((values[name]?.state ?? 'available') == 'low')
          'note': buildAreaNote(
            values[name]?.meja ?? 1,
            values[name]?.kursi ?? 2,
            values[name]?.area ?? 1,
          ),
      },
  };
  return jsonEncode(payload);
}

/// Layar Pengaturan: petugas menandai tiap area tersedia / hampir penuh /
/// penuh secara manual. Status ini dibaca landing page `/rsvp`.
class AreaSettingsScreen extends StatefulWidget {
  final ApiClient? apiClient;
  const AreaSettingsScreen({super.key, this.apiClient});

  @override
  State<AreaSettingsScreen> createState() => _AreaSettingsScreenState();
}

class _AreaSettingsScreenState extends State<AreaSettingsScreen> {
  late ApiClient _api;
  final _authStore = AuthStore();

  Map<String, AreaFormValue> _areas = parseAreaForm(null);
  bool _loading = true;
  bool _saving = false;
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
      final settings = await _api.fetchSiteSettings(token: token);
      if (!mounted) return;
      final parsed = parseAreaForm(settings['area_status']);
      setState(() {
        _areas = parsed;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = e is ApiException ? e.message : 'Gagal memuat status area.';
      });
    }
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final token = await _authStore.read() ?? '';
      await _api.updateSiteSettings(
        token: token,
        patch: {'area_status': encodeAreaForm(_areas)},
      );
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Status area tersimpan.')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = e is ApiException ? e.message : 'Gagal menyimpan status area.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Pengaturan Area')),
      body: _buildBody(scheme, text),
    );
  }

  Widget _buildBody(ColorScheme scheme, TextTheme text) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    // Selalu scrollable — hindari overflow vertikal saat landscape.
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Status ini langsung tampil di halaman reservasi. '
            'Area penuh tetap terlihat tapi tidak bisa dipilih.',
            style: text.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(
                _error!,
                style: text.bodyMedium?.copyWith(color: scheme.error),
              ),
            ),
          for (final name in kAreaNames) _buildAreaCard(name, scheme, text),
          const SizedBox(height: 8),
          FilledButton.icon(
            onPressed: _saving ? null : _save,
            icon: _saving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.save_outlined),
            label: Text(_saving ? 'Menyimpan…' : 'Simpan'),
          ),
        ],
      ),
    );
  }

  Widget _buildAreaCard(String name, ColorScheme scheme, TextTheme text) {
    final value = _areas[name]!;
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(name, style: text.titleMedium),
            const SizedBox(height: 4),
            for (final entry in kAreaStates.entries)
              RadioListTile<String>(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text(entry.value),
                value: entry.key,
                groupValue: value.state,
                onChanged: (next) {
                  if (next == null) return;
                  setState(() => value.state = next);
                },
              ),
            if (value.state == 'low') ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: _noteDropdown(
                      label: 'Meja',
                      value: value.meja,
                      options: kNoteMejaOptions,
                      onChanged: (next) {
                        if (next == null) return;
                        setState(() => value.meja = next);
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _noteDropdown(
                      label: 'Kursi',
                      value: value.kursi,
                      options: kNoteKursiOptions,
                      onChanged: (next) {
                        if (next == null) return;
                        setState(() => value.kursi = next);
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _noteDropdown(
                      label: 'Area',
                      value: value.area,
                      options: kNoteAreaOptions,
                      onChanged: (next) {
                        if (next == null) return;
                        setState(() => value.area = next);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                buildAreaNote(value.meja, value.kursi, value.area),
                style: text.bodySmall?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _noteDropdown({
    required String label,
    required int value,
    required List<int> options,
    required ValueChanged<int?> onChanged,
  }) {
    return DropdownButtonFormField<int>(
      initialValue: value,
      isDense: true,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
        contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      ),
      items: [
        for (final n in options) DropdownMenuItem<int>(value: n, child: Text('$n')),
      ],
      onChanged: onChanged,
    );
  }
}
