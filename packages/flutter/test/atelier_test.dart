import 'dart:ui' show ColorSpace, FontVariation;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../generated/aifina_tokens.g.dart';

void main() {
  test('dark accounting semantics survive an untrusted brand patch', () {
    const expected = {
      'ax.color.accounting.red_storno': 0xFFD40C1A,
      'ax.color.accounting.red_storno.fg': 0xFFFF9892,
      'ax.color.status.danger': 0xFFFF9892,
      'ax.color.accounting.debit': 0xFF68D5BC,
      'ax.color.accounting.credit': 0xFF98BCFF,
      'ax.color.tax.urgent': 0xFFFFBD73,
    };
    const dark = AfThemeData(brightness: Brightness.dark);
    final patched = dark.enforceProtectedInvariants({
      for (final key in expected.keys) key: const Color(0xFFFFFF00),
      'ax.color.accent': const Color(0xFFFFFF00),
    });
    expect(AfProtectedInvariants.dark.keys, unorderedEquals(expected.keys));
    for (final entry in expected.entries) {
      expect(patched[entry.key]!.toARGB32(), entry.value);
    }
    expect(patched['ax.color.accent']!.toARGB32(), 0xFFFFFF00);
    expect(dark.color('ax.color.canvas').toARGB32(), 0xFF141211);
    const p3 = AfThemeData(gamut: ColorSpace.displayP3);
    final red = p3.color('ax.color.accounting.red_storno');
    expect(red.colorSpace, ColorSpace.displayP3);
    expect(red.r, closeTo(0.762459, 0.000001));
    expect(red.g, closeTo(0.173382, 0.000001));
  });

  test('density and contrast are independent of brightness', () {
    for (final brightness in Brightness.values) {
      for (final density in AfDensity.values) {
        for (final contrast in AfContrast.values) {
          final data = AfThemeData(
            brightness: brightness,
            density: density,
            contrast: contrast,
          );
          expect(data.rowHeight, density == AfDensity.compact ? 28 : 44);
          final weight = contrast == AfContrast.high ? 600 : 400;
          expect(data.bodyStyle(2).fontWeight, FontWeight(weight));
          expect(data.bodyStyle(2).fontVariations, [
            FontVariation.weight(weight.toDouble()),
          ]);
          expect(
            data.colors.keys.where(
              (key) => key.startsWith('ax.color.organization.'),
            ),
            hasLength(12),
          );
        }
      }
    }
    const light = AfThemeData();
    expect(light.organizationColor('0012345678').toARGB32(), 0xFF217B3F);
    expect(light.color('ax.color.canvas').toARGB32(), 0xFFFAF8F4);
    expect(light.color('ax.color.yellow.text').toARGB32(), 0xFF7A7A00);
    expect(light.color('ax.color.on.yellow').toARGB32(), 0xFF1B1917);
  });

  testWidgets('a density switch skips color-only dependents', (tester) async {
    var builds = 0;
    final child = Builder(
      builder: (context) {
        builds++;
        AfTheme.of(context, aspect: AfThemeAspect.colors);
        return const SizedBox.shrink();
      },
    );
    await tester.pumpWidget(AfTheme(data: const AfThemeData(), child: child));
    await tester.pumpWidget(
      AfTheme(
        data: const AfThemeData(density: AfDensity.compact),
        child: child,
      ),
    );
    expect(builds, 1);
    await tester.pumpWidget(
      AfTheme(
        data: const AfThemeData(brightness: Brightness.dark),
        child: child,
      ),
    );
    expect(builds, 2);
  });
}
