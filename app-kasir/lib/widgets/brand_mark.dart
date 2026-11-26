import 'package:flutter/material.dart';

/// Logo Seasons dari `assets/images/logo_seasons.png` (favicon website).
///
/// Dipakai di splash, layar login, dan header reservasi agar identitas visual
/// sama dengan website.
class BrandMark extends StatelessWidget {
  final double size;
  final double radius;
  final bool withShadow;

  const BrandMark({
    super.key,
    this.size = 78,
    this.radius = 24,
    this.withShadow = true,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Container(
      height: size,
      width: size,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(radius),
        boxShadow: withShadow
            ? [
                BoxShadow(
                  color: scheme.shadow.withValues(alpha: 0.16),
                  blurRadius: size * 0.28,
                  offset: Offset(0, size * 0.12),
                ),
              ]
            : null,
      ),
      clipBehavior: Clip.antiAlias,
      child: Image.asset(
        'assets/images/logo_seasons.png',
        fit: BoxFit.cover,
        filterQuality: FilterQuality.medium,
        semanticLabel: 'Logo Seasons Coffee',
      ),
    );
  }
}
