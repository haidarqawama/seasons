import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:seasons/services/api_client.dart';
import 'package:seasons/screens/login_screen.dart';
import 'package:seasons/screens/reservations_screen.dart';

void main() {
  testWidgets('form kosong + Masuk → error tampil, tetap login', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});

    final client = MockClient((req) async {
      return http.Response('{"error":"username dan password wajib diisi"}', 400);
    });

    await tester.pumpWidget(MaterialApp(home: LoginScreen(apiClient: ApiClient(client: client))));

    await tester.tap(find.text('Masuk'));
    await tester.pump();

    expect(find.text('username dan password wajib diisi'), findsOneWidget);
    expect(find.byType(LoginScreen), findsOneWidget);
  });

  testWidgets('admin / salah → AuthException 401, error tampil', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});

    final client = MockClient((req) async {
      return http.Response('{"error":"username atau password salah"}', 401);
    });

    await tester.pumpWidget(MaterialApp(home: LoginScreen(apiClient: ApiClient(client: client))));

    await tester.enterText(find.byType(TextFormField).first, 'admin');
    await tester.enterText(find.byType(TextFormField).last, 'salah');
    await tester.tap(find.text('Masuk'));
    await tester.pump();

    expect(find.text('username atau password salah'), findsOneWidget);
  });

  testWidgets('admin / admin123 → token, pindah ke layar daftar', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});

    final client = MockClient((req) async {
      return http.Response(
        '{"token":"tok-123","token_type":"Bearer","username":"admin","expires_at":"2026-11-23T10:00:00Z"}',
        200,
      );
    });

    await tester.pumpWidget(MaterialApp(home: LoginScreen(apiClient: ApiClient(client: client))));

    await tester.enterText(find.byType(TextFormField).first, 'admin');
    await tester.enterText(find.byType(TextFormField).last, 'admin123');
    await tester.tap(find.text('Masuk'));
    await tester.pumpAndSettle();

    expect(find.byType(ReservationsScreen), findsOneWidget);
  });
}
