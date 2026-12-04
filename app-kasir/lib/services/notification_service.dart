/// Layanan notifikasi push FCM untuk aplikasi kasir.
///
/// Alur:
/// - Minta izin notifikasi (Android 13+ `POST_NOTIFICATIONS`).
/// - Buat channel `reservations` ("Reservasi", importance tinggi, suara aktif).
/// - Foreground: `FirebaseMessaging.onMessage` → tampilkan notifikasi lokal.
/// - Background/terminated: payload `notification` ditangani sistem (tray),
///   tidak perlu handler Dart. Ketuk notifikasi → `onMessageOpenedApp` /
///   `getInitialMessage` → callback [onOpenReservations].
/// - Registrasi token: setelah login, saat aplikasi start (bila JWT ada),
///   dan saat token refresh.
import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'api_client.dart';
import 'auth_store.dart';

/// ID channel notifikasi — dipakai pesan FCM `android.channel_id`.
const kReservationChannelId = 'reservations';

/// Memetakan field `data['type']` pada FCM ke index tab di `HomeScreen`:
/// 0 = Reservasi, 1 = Feedback, 2 = Chat.
int tabIndexForNotificationType(String? type) {
  switch (type) {
    case 'critique':
      return 1;
    case 'chat':
      return 2;
    default:
      return 0;
  }
}

class NotificationService {
  NotificationService({ApiClient? apiClient})
      : _api = apiClient ?? ApiClient();

  final ApiClient _api;
  final _local = FlutterLocalNotificationsPlugin();

  /// Dipanggil saat notifikasi dibuka (tap) sesuai tipe notifikasi.
  VoidCallback? onOpenReservations;
  VoidCallback? onOpenCritiques;
  VoidCallback? onOpenChat;

  bool _initialized = false;

  /// Inisialisasi: izin, channel, listener pesan, dan registrasi token awal.
  Future<void> init() async {
    if (_initialized) return;
    _initialized = true;

    try {
      await FirebaseMessaging.instance.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      // Icon notifikasi = 4 segmen logo Seasons (warna asli, transparan).
      // Status bar Android tetap memonokromkan small icon; warna asli tampil
      // di panel (largeIcon + icon header).
      const androidInit = AndroidInitializationSettings('@drawable/ic_notification');
      await _local.initialize(
        settings: const InitializationSettings(android: androidInit),
        onDidReceiveNotificationResponse: (resp) =>
            handleNotificationType(resp.payload),
      );
      await _local
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(
            const AndroidNotificationChannel(
              kReservationChannelId,
              'Reservasi',
              description: 'Notifikasi reservasi masuk',
              importance: Importance.high,
              playSound: true,
            ),
          );

      // Foreground: tampilkan notifikasi lokal dari payload FCM.
      FirebaseMessaging.onMessage.listen(_onForegroundMessage);

      // Ketuk notifikasi saat aplikasi berjalan di background.
      FirebaseMessaging.onMessageOpenedApp.listen(
        (msg) => handleNotificationType(msg.data['type']?.toString()),
      );

      // Ketuk notifikasi saat aplikasi terbangun dari terminated.
      final initial = await FirebaseMessaging.instance.getInitialMessage();
      if (initial != null) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          handleNotificationType(initial.data['type']?.toString());
        });
      }

      // Token berubah (mis. revoke/reset) → daftar ulang.
      // ignore: deprecated_member_use
      FirebaseMessaging.instance.onTokenRefresh.listen((token) => _register(token));

      await registerNow();
    } catch (e) {
      debugPrint('Notification init gagal: $e');
    }
  }

  /// Ambil FCM token dan daftarkan ke backend. Aman dipanggil berulang;
  /// kegagalan (endpoint belum ada, jaringan) hanya log, tidak crash.
  Future<void> registerNow() async {
    try {
      final jwt = await AuthStore().read();
      if (jwt == null || jwt.isEmpty) return;
      // ignore: deprecated_member_use
      final fcmToken = await FirebaseMessaging.instance.getToken();
      if (fcmToken == null || fcmToken.isEmpty) return;
      await _register(fcmToken, jwt: jwt);
    } catch (e) {
      debugPrint('FCM register gagal: $e');
    }
  }

  Future<void> _register(String fcmToken, {String? jwt}) async {
    try {
      final token = jwt ?? await AuthStore().read();
      if (token == null || token.isEmpty) return;
      await _api.registerDevice(token: token, fcmToken: fcmToken);
      debugPrint('FCM token terdaftar');
    } catch (e) {
      debugPrint('FCM register gagal: $e');
    }
  }

  Future<void> _onForegroundMessage(RemoteMessage message) async {
    final notification = message.notification;
    final title = notification?.title ?? message.data['title']?.toString();
    final body = notification?.body ?? message.data['body']?.toString();
    if ((title == null || title.isEmpty) && (body == null || body.isEmpty)) {
      return;
    }
    await _local.show(
      id: DateTime.now().millisecondsSinceEpoch ~/ 1000,
      title: title,
      body: body,
      payload: message.data['type']?.toString(),
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(
          kReservationChannelId,
          'Reservasi',
          channelDescription: 'Notifikasi reservasi masuk',
          icon: 'ic_notification',
          largeIcon: DrawableResourceAndroidBitmap('ic_launcher'),
          importance: Importance.high,
          priority: Priority.high,
          playSound: true,
        ),
      ),
    );
  }

  void handleNotificationType(String? type) {
    switch (tabIndexForNotificationType(type)) {
      case 1:
        (onOpenCritiques ?? onOpenReservations)?.call();
        break;
      case 2:
        (onOpenChat ?? onOpenReservations)?.call();
        break;
      default:
        onOpenReservations?.call();
    }
  }
}
