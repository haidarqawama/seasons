import 'package:test/test.dart';

void main() {
  test('parsing menu_names menghasilkan format koma dan fallback "-"', () {
    String parseMenus(dynamic rawMenus) {
      final menus = rawMenus is List
          ? rawMenus.whereType<String>().where((s) => s.trim().isNotEmpty).toList()
          : const <String>[];
      return menus.isEmpty ? '-' : menus.join(', ');
    }

    expect(parseMenus(['Kopi Tubruk', 'Croissant']), 'Kopi Tubruk, Croissant');
    expect(parseMenus(['Kopi Tubruk']), 'Kopi Tubruk');
    expect(parseMenus([]), '-');
    expect(parseMenus(null), '-');
    expect(parseMenus(['', '  ']), '-');
    expect(parseMenus(['Latte', '']), 'Latte');
  });
}
