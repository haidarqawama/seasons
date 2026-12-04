import 'package:flutter_test/flutter_test.dart';
import 'package:seasons/services/notification_service.dart';

void main() {
  test('tabIndexForNotificationType memetakan tipe ke index tab', () {
    expect(tabIndexForNotificationType('reservation'), 0);
    expect(tabIndexForNotificationType('critique'), 1);
    expect(tabIndexForNotificationType('chat'), 2);
    expect(tabIndexForNotificationType(null), 0);
    expect(tabIndexForNotificationType(''), 0);
    expect(tabIndexForNotificationType('lainnya'), 0);
  });

  test('NotificationService.handleNotificationType memanggil callback sesuai tipe', () {
    var opened = '';
    final svc = NotificationService()
      ..onOpenReservations = () {
        opened = 'reservations';
      }
      ..onOpenCritiques = () {
        opened = 'critiques';
      }
      ..onOpenChat = () {
        opened = 'chat';
      };

    svc.handleNotificationType('chat');
    expect(opened, 'chat');

    svc.handleNotificationType('critique');
    expect(opened, 'critiques');

    svc.handleNotificationType('reservation');
    expect(opened, 'reservations');

    svc.handleNotificationType(null);
    expect(opened, 'reservations');
  });
}
