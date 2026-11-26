/// Model reservasi yang cocok dengan respons backend (snake_case).
class Reservation {
  final int id;
  final String name;
  final String phone;
  final int partySize;
  final String reservedDate;
  final String reservedTime;
  final String area;
  final String note;
  final String status;
  final DateTime createdAt;

  Reservation({
    required this.id,
    required this.name,
    required this.phone,
    required this.partySize,
    required this.reservedDate,
    required this.reservedTime,
    required this.area,
    required this.note,
    required this.status,
    required this.createdAt,
  });

  factory Reservation.fromJson(Map<String, dynamic> json) {
    return Reservation(
      id: json['id'] as int,
      name: json['name'] as String,
      phone: json['phone'] as String,
      partySize: json['party_size'] as int,
      reservedDate: json['reserved_date'] as String,
      reservedTime: json['reserved_time'] as String,
      area: json['area'] as String,
      note: json['note'] as String,
      status: json['status'] as String,
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }
}
