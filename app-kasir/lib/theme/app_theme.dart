import 'package:flutter/material.dart';

/// Palet warna Seasons Coffee, diselaraskan dengan brand website
/// (`frontend/app/globals.css`: ink, paper, cream, terra, sage).
abstract final class AppColors {
  static const ink = Color(0xFF023232);
  static const ink2 = Color(0xFF0A4542);
  static const inkDeep = Color(0xFF012424);
  static const paper = Color(0xFFFBF7F0);
  static const cream = Color(0xFFECE4DB);
  static const cream2 = Color(0xFFDED3C4);
  static const terra = Color(0xFFC58D7D);
  static const terraDeep = Color(0xFFAD7565);
  static const terraInk = Color(0xFF8F4D38);
  static const sage = Color(0xFFCAC0A1);
  static const sageSoft = Color(0xFFE6DFCD);
  static const red = Color(0xFFB3261E);
}

/// Theme aplikasi kasir Seasons (Material 3, terang dan gelap).
abstract final class AppTheme {
  static ThemeData get light => _build(_lightScheme(), Brightness.light);

  static ThemeData get dark => _build(_darkScheme(), Brightness.dark);

  static ColorScheme _lightScheme() {
    return ColorScheme.fromSeed(
      seedColor: AppColors.ink,
      brightness: Brightness.light,
    ).copyWith(
      primary: AppColors.ink,
      onPrimary: AppColors.paper,
      primaryContainer: const Color(0xFFD8E5E2),
      onPrimaryContainer: AppColors.inkDeep,
      secondary: AppColors.terraInk,
      onSecondary: AppColors.paper,
      secondaryContainer: const Color(0xFFF3E1DA),
      onSecondaryContainer: const Color(0xFF5A2E22),
      tertiary: const Color(0xFF3F7A62),
      onTertiary: Colors.white,
      tertiaryContainer: const Color(0xFFD9E8E0),
      onTertiaryContainer: const Color(0xFF123B2C),
      error: AppColors.red,
      onError: Colors.white,
      errorContainer: const Color(0xFFF9DEDC),
      onErrorContainer: const Color(0xFF410E0B),
      surface: AppColors.paper,
      onSurface: const Color(0xFF14201F),
      surfaceContainerLowest: Colors.white,
      surfaceContainerLow: const Color(0xFFF7F1E8),
      surfaceContainer: const Color(0xFFF2EBE0),
      surfaceContainerHigh: const Color(0xFFEDE4D7),
      surfaceContainerHighest: const Color(0xFFEFE7DA),
      onSurfaceVariant: const Color(0xFF5C6663),
      outline: const Color(0xFF8A948F),
      outlineVariant: const Color(0xFFE2D9CB),
      shadow: Colors.black,
    );
  }

  static ColorScheme _darkScheme() {
    return ColorScheme.fromSeed(
      seedColor: AppColors.ink2,
      brightness: Brightness.dark,
    ).copyWith(
      primary: const Color(0xFF9CC7BE),
      onPrimary: AppColors.inkDeep,
      primaryContainer: AppColors.ink2,
      onPrimaryContainer: const Color(0xFFD8E5E2),
      secondary: AppColors.terra,
      onSecondary: const Color(0xFF3A1E16),
      secondaryContainer: const Color(0xFF5A3328),
      onSecondaryContainer: const Color(0xFFF3E1DA),
      tertiary: const Color(0xFF9FC9B3),
      onTertiary: const Color(0xFF0B2E22),
      tertiaryContainer: const Color(0xFF1E4A38),
      onTertiaryContainer: const Color(0xFFD9E8E0),
      error: const Color(0xFFF2B8B5),
      onError: const Color(0xFF601410),
      errorContainer: const Color(0xFF8C1D18),
      onErrorContainer: const Color(0xFFF9DEDC),
      surface: AppColors.inkDeep,
      onSurface: const Color(0xFFEDE6DA),
      surfaceContainerLowest: const Color(0xFF082B2A),
      surfaceContainerLow: const Color(0xFF0A3030),
      surfaceContainer: const Color(0xFF0E3836),
      surfaceContainerHigh: const Color(0xFF14413F),
      surfaceContainerHighest: const Color(0xFF1A4A47),
      onSurfaceVariant: const Color(0xFFC3D2CD),
      outline: const Color(0xFF6E807A),
      outlineVariant: const Color(0xFF234A46),
      shadow: Colors.black,
    );
  }

  static ThemeData _build(ColorScheme scheme, Brightness brightness) {
    final base = ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: scheme.surface,
    );

    final textTheme = base.textTheme
        .apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface)
        .copyWith(
          headlineMedium: base.textTheme.headlineMedium?.copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: -0.8,
            height: 1.15,
          ),
          headlineSmall: base.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: -0.5,
          ),
          titleLarge: base.textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w700,
            letterSpacing: -0.2,
          ),
          titleMedium: base.textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.w700,
          ),
          bodyMedium: base.textTheme.bodyMedium?.copyWith(height: 1.45),
          bodySmall: base.textTheme.bodySmall?.copyWith(height: 1.35),
          labelLarge: base.textTheme.labelLarge?.copyWith(
            fontWeight: FontWeight.w700,
            letterSpacing: 0.1,
          ),
        );

    return base.copyWith(
      textTheme: textTheme,
      appBarTheme: AppBarThemeData(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        foregroundColor: scheme.onSurface,
        titleTextStyle: textTheme.titleLarge,
      ),
      cardTheme: CardThemeData(
        color: scheme.surfaceContainerLowest,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(color: scheme.outlineVariant),
        ),
      ),
      inputDecorationTheme: InputDecorationThemeData(
        filled: true,
        fillColor: scheme.surfaceContainerLowest,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        labelStyle: TextStyle(
          color: scheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
        ),
        floatingLabelStyle: TextStyle(
          color: scheme.primary,
          fontWeight: FontWeight.w600,
        ),
        hintStyle: TextStyle(color: scheme.onSurfaceVariant.withValues(alpha: 0.7)),
        prefixIconColor: scheme.onSurfaceVariant,
        suffixIconColor: scheme.onSurfaceVariant,
        border: _inputBorder(scheme.outlineVariant),
        enabledBorder: _inputBorder(scheme.outlineVariant),
        focusedBorder: _inputBorder(scheme.primary, width: 1.6),
        errorBorder: _inputBorder(scheme.error),
        focusedErrorBorder: _inputBorder(scheme.error, width: 1.6),
        errorStyle: TextStyle(
          color: scheme.error,
          fontWeight: FontWeight.w500,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: scheme.primary,
          foregroundColor: scheme.onPrimary,
          disabledBackgroundColor: scheme.primary.withValues(alpha: 0.4),
          disabledForegroundColor: scheme.onPrimary.withValues(alpha: 0.9),
          minimumSize: const Size(0, 52),
          textStyle: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.2,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.primary,
          side: BorderSide(color: scheme.outlineVariant),
          minimumSize: const Size(0, 48),
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: scheme.primary,
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: scheme.surfaceContainerHighest,
        selectedColor: scheme.primaryContainer,
        side: BorderSide.none,
        labelStyle: TextStyle(
          color: scheme.onSurfaceVariant,
          fontWeight: FontWeight.w500,
          fontSize: 13,
        ),
        secondaryLabelStyle: TextStyle(
          color: scheme.onPrimaryContainer,
          fontWeight: FontWeight.w700,
          fontSize: 13,
        ),
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      ),
      dividerTheme: DividerThemeData(
        color: scheme.outlineVariant,
        thickness: 1,
        space: 1,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: scheme.primary),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: scheme.inverseSurface,
        contentTextStyle: TextStyle(color: scheme.onInverseSurface),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    );
  }

  static OutlineInputBorder _inputBorder(Color color, {double width = 1.2}) {
    return OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: BorderSide(color: color, width: width),
    );
  }
}
