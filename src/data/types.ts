// Tipe data
export type Role = 'peminjam' | 'admin_gedung' | 'pimpinan';

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  unit: string;
  kind?: 'mhs' | 'dosen' | 'org' | 'unit';
  idNumber: string;
  org?: string;
  buildingIds?: string[];
  phone?: string;
  notifyEmail?: boolean;
  notifyWa?: boolean;
};

export type Building = {
  id: string;
  code: string;
  name: string;
  group?: string;
};

export type RoomStatus = 'aktif' | 'perbaikan';

export type Room = {
  id: string;
  name: string;
  buildingId: string;
  floor: number;
  capacity: number;
  facilities: string[];
  status: RoomStatus;
  photos: string[];
  type?: string;
  univ?: boolean;
  note?: string;
};

export type Level = 'gedung' | 'universitas';

export type BookingStatus = 'menunggu' | 'disetujui' | 'ditolak' | 'dibatalkan';

export type Letter = {
  name: string;
  size: number;
  uri: string | null;
};

export type Booking = {
  id: string;
  roomId: string;
  userId: string;
  title: string;
  org: string;
  level: Level;
  date: string;
  start: number;
  end: number;
  participants: number;
  letter: Letter;
  note?: string;
  status: BookingStatus;
  createdAt: number;
  reviewedAt?: number;
  reviewerId?: string;
  rejectReason?: string;
  reviewNote?: string;
  cancelledAt?: number;
  cancelReason?: string;
};

export type ClassSchedule = {
  id: string;
  roomId: string;
  weekday: number;
  start: number;
  end: number;
  title: string;
  org: string;
};

export type Notification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  bookingId?: string;
  createdAt: number;
  read: boolean;
};

export type DB = {
  version: number;
  users: User[];
  buildings: Building[];
  rooms: Room[];
  classes: ClassSchedule[];
  bookings: Booking[];
  notifications: Notification[];
  seq: number;
};

export type Slot =
  | { kind: 'kosong'; start: number; end: number }
  | { kind: 'kuliah'; start: number; end: number; title: string; org: string }
  | { kind: 'booking'; start: number; end: number; booking: Booking };
