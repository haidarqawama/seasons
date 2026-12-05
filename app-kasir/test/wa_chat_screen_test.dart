import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:seasons/screens/wa_chat_screen.dart';
import 'package:seasons/services/api_client.dart';

void main() {
  testWidgets('tampil QR saat WhatsApp belum terhubung', (tester) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});
    final client = MockClient((req) async {
      if (req.url.path == '/api/v1/admin/wa/status') {
        return http.Response(
          jsonEncode({'connected': false, 'phone': '', 'qr_code': '2@dummyqr'}),
          200,
        );
      }
      return http.Response('not found', 404);
    });

    await tester.pumpWidget(
      MaterialApp(
        home: WaChatScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(QrImageView), findsOneWidget);
    expect(find.textContaining('Scan QR'), findsOneWidget);
  });

  testWidgets('tampil daftar chat saat terhubung dan bisa balas pesan', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});
    String? sentBody;
    final messages = <Map<String, dynamic>>[
      {
        'id': 1,
        'chat_jid': '6281234567890@s.whatsapp.net',
        'sender_name': 'Sinta',
        'direction': 'in',
        'body': 'Halo min, meja outdoor ready?',
        'created_at': '2026-12-04T10:00:00Z',
      },
    ];

    final client = MockClient((req) async {
      if (req.url.path == '/api/v1/admin/wa/status') {
        return http.Response(
          jsonEncode({
            'connected': true,
            'phone': '6282330741950',
            'qr_code': '',
          }),
          200,
        );
      }
      if (req.url.path == '/api/v1/admin/wa/chats') {
        return http.Response(
          jsonEncode({
            'items': [
              {
                'chat_jid': '6281234567890@s.whatsapp.net',
                'sender_name': 'Sinta',
                'avatar_url': '',
                'last_body': 'Halo min, meja outdoor ready?',
                'last_direction': 'in',
                'unread_count': 0,
                'updated_at': '2026-12-04T10:00:00Z',
              },
            ],
          }),
          200,
        );
      }
      if (req.url.path ==
          '/api/v1/admin/wa/chats/6281234567890%40s.whatsapp.net/messages') {
        return http.Response(jsonEncode({'items': messages}), 200);
      }
      if (req.method == 'POST' &&
          req.url.path ==
              '/api/v1/admin/wa/chats/6281234567890%40s.whatsapp.net/send') {
        final decoded = jsonDecode(req.body) as Map<String, dynamic>;
        sentBody = decoded['text'] as String?;
        messages.add({
          'id': 2,
          'chat_jid': '6281234567890@s.whatsapp.net',
          'sender_name': 'Sinta',
          'direction': 'out',
          'body': sentBody,
          'created_at': '2026-12-04T10:01:00Z',
        });
        return http.Response(jsonEncode({'sent': true}), 200);
      }
      return http.Response('not found ${req.url.path}', 404);
    });

    await tester.pumpWidget(
      MaterialApp(
        home: WaChatScreen(apiClient: ApiClient(client: client)),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Sinta'), findsOneWidget);
    expect(find.text('Halo min, meja outdoor ready?'), findsOneWidget);

    await tester.tap(find.text('Sinta'));
    await tester.pumpAndSettle();

    expect(find.text('Halo min, meja outdoor ready?'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'Siap, masih tersedia kak');
    await tester.tap(find.byIcon(Icons.send));
    await tester.pumpAndSettle();

    expect(sentBody, 'Siap, masih tersedia kak');
    expect(find.text('Siap, masih tersedia kak'), findsOneWidget);
  });

  testWidgets(
    'urut chat terbaru dari updated_at, tampil badge unread & hilang saat dibuka',
    (tester) async {
      SharedPreferences.setMockInitialValues({'jwt_token': 'fake-token'});
      var sintaUnread = 3;
      final client = MockClient((req) async {
        if (req.url.path == '/api/v1/admin/wa/status') {
          return http.Response(
            jsonEncode({'connected': true, 'phone': '6282330741950', 'qr_code': ''}),
            200,
          );
        }
        if (req.url.path == '/api/v1/admin/wa/chats') {
          return http.Response(
            jsonEncode({
              'items': [
                {
                  'chat_jid': '628111111111@s.whatsapp.net',
                  'sender_name': 'Budi',
                  'avatar_url': '',
                  'last_body': 'Pesan kemarin',
                  'last_direction': 'in',
                  'unread_count': 0,
                  'updated_at': '2026-12-04T08:00:00Z',
                },
                {
                  'chat_jid': '628222222222@s.whatsapp.net',
                  'sender_name': 'Sinta',
                  'avatar_url': '',
                  'last_body': 'Pesan barusan',
                  'last_direction': 'in',
                  'unread_count': sintaUnread,
                  'updated_at': '2026-12-04T11:30:00Z',
                },
              ],
            }),
            200,
          );
        }
        if (req.url.path ==
            '/api/v1/admin/wa/chats/628222222222%40s.whatsapp.net/messages') {
          sintaUnread = 0;
          return http.Response(
            jsonEncode({
              'items': [
                {
                  'id': 10,
                  'chat_jid': '628222222222@s.whatsapp.net',
                  'sender_name': 'Sinta',
                  'direction': 'in',
                  'body': 'Pesan barusan',
                  'created_at': '2026-12-04T11:30:00Z',
                },
              ],
            }),
            200,
          );
        }
        return http.Response('not found ${req.url.path}', 404);
      });

      await tester.pumpWidget(
        MaterialApp(home: WaChatScreen(apiClient: ApiClient(client: client))),
      );
      await tester.pumpAndSettle();

      expect(
        tester.getTopLeft(find.text('Sinta')).dy,
        lessThan(tester.getTopLeft(find.text('Budi')).dy),
      );
      expect(find.text('3'), findsOneWidget);

      await tester.tap(find.text('Sinta'));
      await tester.pumpAndSettle();
      await tester.pageBack();
      await tester.pumpAndSettle();

      expect(find.text('3'), findsNothing);
    },
  );
}
