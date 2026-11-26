import 'dart:async';

import 'package:shared_preferences/shared_preferences.dart';

/// Penyimpanan token JWT (kunci "jwt_token").
class AuthStore {
  static const _key = 'jwt_token';

  Future<String?> read() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_key);
  }

  Future<void> write(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, token);
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_key);
  }
}
