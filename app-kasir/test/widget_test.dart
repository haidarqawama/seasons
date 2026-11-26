import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:seasons/main.dart';
import 'package:seasons/screens/login_screen.dart';

void main() {
  testWidgets('app builds dan menampilkan layar login', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const KasirApp());
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
    expect(find.text('Masuk'), findsOneWidget);
  });
}
