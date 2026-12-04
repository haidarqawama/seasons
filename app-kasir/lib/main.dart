import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/auth_store.dart';
import 'services/notification_service.dart';
import 'theme/app_theme.dart';
import 'widgets/brand_mark.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp();
  } catch (e) {
    debugPrint('Firebase init gagal: $e');
  }
  runApp(const KasirApp());
}

class KasirApp extends StatefulWidget {
  const KasirApp({super.key});

  @override
  State<KasirApp> createState() => _KasirAppState();
}

class _KasirAppState extends State<KasirApp> {
  bool _hasToken = false;
  bool _loading = true;
  int _pendingTab = 0;
  final _homeKey = GlobalKey<HomeScreenState>();
  final _notifications = NotificationService();

  @override
  void initState() {
    super.initState();
    // Ketuk notifikasi (foreground/background/terminated) → buka tab tujuan.
    _notifications.onOpenReservations = () => _openTab(0);
    _notifications.onOpenCritiques = () => _openTab(1);
    _notifications.onOpenChat = () => _openTab(2);
    _start();
  }

  void _openTab(int tab) {
    if (!mounted) return;
    setState(() => _pendingTab = tab);
    _homeKey.currentState?.select(tab);
    _checkToken();
  }

  Future<void> _start() async {
    // Cek token lokal dulu agar splash tidak pernah stuck menunggu izin/FCM/jaringan.
    await _checkToken();
    unawaited(_notifications.init());
  }

  Future<void> _checkToken() async {
    final token = await AuthStore().read();
    if (!mounted) return;
    setState(() {
      _hasToken = token != null && token.isNotEmpty;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Seasons',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: ThemeMode.system,
      home: _loading
          ? const _SplashScreen()
          : _hasToken
              ? HomeScreen(key: _homeKey, initialTab: _pendingTab)
              : const LoginScreen(),
    );
  }
}

/// Layar pembuka singkat saat memeriksa token tersimpan.
class _SplashScreen extends StatelessWidget {
  const _SplashScreen();

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const BrandMark(),
            const SizedBox(height: 20),
            Text('Seasons', style: text.titleLarge),
            const SizedBox(height: 20),
            SizedBox(
              height: 26,
              width: 26,
              child: CircularProgressIndicator(
                strokeWidth: 2.6,
                color: scheme.primary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
