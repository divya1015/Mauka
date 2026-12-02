import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mauka_mobile/main.dart';

void main() {
  testWidgets('MaukaApp renders without crashing', (WidgetTester tester) async {
    await tester.pumpWidget(const MaukaApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
