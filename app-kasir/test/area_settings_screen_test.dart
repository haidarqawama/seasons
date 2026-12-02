import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:seasons/screens/area_settings_screen.dart';
import 'package:seasons/services/api_client.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({'jwt_token': 'tok-test'});
  });

  test('parseAreaForm mengisi default available saat kosong atau rusak', () {
    for (final raw in [null, '', '   ', 'bukan-json', '{}']) {
      final parsed = parseAreaForm(raw);
      expect(parsed.keys, kAreaNames);
      for (final name in kAreaNames) {
        expect(parsed[name]!.state, 'available');
        expect(parsed[name]!.note, '');
      }
    }
  });

  test('parseAreaForm mempertahankan state sah + note dan encodeAreaForm bersih', () {
    final raw = jsonEncode({
      'Indoor': {
        'state': 'low',
        'note': '2 meja 4 kursi (tersedia 3 area)',
      },
      'Outdoor': {'state': 'full', 'note': 'diabaikan'},
      'Indoor Smoking': {'state': 'ngawur'},
    });
    final parsed = parseAreaForm(raw);
    expect(parsed['Indoor']!.state, 'low');
    expect(parsed['Indoor']!.meja, 2);
    expect(parsed['Indoor']!.kursi, 4);
    expect(parsed['Indoor']!.area, 3);
    expect(parsed['Outdoor']!.state, 'full');
    expect(parsed['Indoor Smoking']!.state, 'available');
    expect(parsed['Co-working Space']!.state, 'available');

    final encoded = jsonDecode(encodeAreaForm(parsed)) as Map<String, dynamic>;
    expect(encoded['Indoor'], {
      'state': 'low',
      'note': '2 meja 4 kursi (tersedia 3 area)',
    });
    expect(encoded['Outdoor'], {'state': 'full'});
  });

  testWidgets('AreaSettingsScreen muat data, pilih low + dropdown, lalu simpan', (
    tester,
  ) async {
    Map<String, dynamic>? savedPatch;
    final client = MockClient((req) async {
      if (req.method == 'GET' && req.url.path == '/api/v1/admin/site') {
        return http.Response(
          jsonEncode({
            'area_status': jsonEncode({
              'Indoor': {'state': 'available'},
              'Outdoor': {'state': 'full'},
              'Indoor Smoking': {'state': 'available'},
              'Co-working Space': {'state': 'available'},
            }),
          }),
          200,
        );
      }
      if (req.method == 'PUT' && req.url.path == '/api/v1/admin/site') {
        savedPatch = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response('{}', 200);
      }
      return http.Response('not found', 404);
    });

    await tester.pumpWidget(
      MaterialApp(
        home: AreaSettingsScreen(
          apiClient: ApiClient(client: client, baseUrl: 'http://localhost'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Keempat area tampil.
    for (final name in kAreaNames) {
      expect(find.text(name), findsOneWidget);
    }

    // Pilih "Hampir penuh" pada kartu pertama (Indoor).
    await tester.tap(find.text('Hampir penuh').first);
    await tester.pumpAndSettle();

    // Ubah pilihan Meja ke 2 (Kursi=2, Area=1 tetap default).
    await tester.tap(find.widgetWithText(DropdownButtonFormField<int>, 'Meja'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('2').last);
    await tester.pumpAndSettle();

    // Simpan.
    await tester.ensureVisible(find.text('Simpan'));
    await tester.tap(find.text('Simpan'));
    await tester.pumpAndSettle();

    expect(savedPatch, isNotNull);
    final decoded =
        jsonDecode(savedPatch!['area_status'] as String) as Map<String, dynamic>;
    expect(decoded['Indoor'], {
      'state': 'low',
      'note': '2 meja 2 kursi (tersedia 1 area)',
    });
    expect(decoded['Outdoor'], {'state': 'full'});
    expect(find.text('Status area tersimpan.'), findsOneWidget);
  });
}
