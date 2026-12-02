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

  test('parseAreaForm mempertahankan state sah + note per baris dan encodeAreaForm bersih', () {
    final raw = jsonEncode({
      'Indoor': {
        'state': 'low',
        'note': '1 meja 2 kursi (1 area), 2 meja 4 kursi (2 area)',
      },
      'Outdoor': {'state': 'full', 'note': 'diabaikan'},
      'Indoor Smoking': {'state': 'ngawur'},
    });
    final parsed = parseAreaForm(raw);
    expect(parsed['Indoor']!.state, 'low');
    expect(parsed['Indoor']!.slots.length, 2);
    expect(parsed['Indoor']!.slots[0].meja, 1);
    expect(parsed['Indoor']!.slots[0].kursi, 2);
    expect(parsed['Indoor']!.slots[0].area, 1);
    expect(parsed['Indoor']!.slots[1].meja, 2);
    expect(parsed['Indoor']!.slots[1].kursi, 4);
    expect(parsed['Indoor']!.slots[1].area, 2);
    expect(parsed['Outdoor']!.state, 'full');
    expect(parsed['Indoor Smoking']!.state, 'available');
    expect(parsed['Co-working Space']!.state, 'available');

    final encoded = jsonDecode(encodeAreaForm(parsed)) as Map<String, dynamic>;
    expect(encoded['Indoor'], {
      'state': 'low',
      'note': '1 meja 2 kursi (1 area), 2 meja 4 kursi (2 area)',
    });
    expect(encoded['Outdoor'], {'state': 'full'});
  });

  testWidgets('AreaSettingsScreen muat data, pilih low + tambah baris + dropdown, lalu simpan', (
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

    // Tambah baris kedua lalu ubah Meja=2, Kursi=4, Area=2 pada baris kedua.
    await tester.tap(find.text('Tambah'));
    await tester.pumpAndSettle();

    await tester.tap(
      find.widgetWithText(DropdownButtonFormField<int>, 'Meja').last,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('2').last);
    await tester.pumpAndSettle();

    await tester.tap(
      find.widgetWithText(DropdownButtonFormField<int>, 'Kursi').last,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('4').last);
    await tester.pumpAndSettle();

    await tester.tap(
      find.widgetWithText(DropdownButtonFormField<int>, 'Area').last,
    );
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
      'note': '1 meja 2 kursi (1 area), 2 meja 4 kursi (2 area)',
    });
    expect(decoded['Outdoor'], {'state': 'full'});
    expect(find.text('Status area tersimpan.'), findsOneWidget);
  });
}
