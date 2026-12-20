import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Room from '../models/Room.js';
import Showtime from '../models/Showtime.js';
import Booking from '../models/Booking.js';
import Coupon from '../models/Coupon.js';

const buildFutureDate = (daysFromToday, hours, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const seedData = async () => {
  try {
    await connectDB();

    // Xóa dữ liệu cũ theo thứ tự phụ thuộc
    await Promise.all([
      Booking.deleteMany({}),
      Showtime.deleteMany({}),
      Coupon.deleteMany({}),
      Room.deleteMany({}),
      Movie.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Cleared existing collections.');

    // 1. Seed 2 tài khoản mẫu
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('123456', salt);

    const [_adminUser, sampleUser] = await User.insertMany([
      {
        name: 'Quản trị viên Mini Cinema',
        email: 'admin@cinema.vn',
        password: hashedPassword,
        role: 'admin',
      },
      {
        name: 'Nguyễn Văn An',
        email: 'user@cinema.vn',
        password: hashedPassword,
        role: 'user',
      },
    ]);

    // 2. Seed 10 phim (6 now_showing, 4 coming_soon)
    const movies = await Movie.insertMany([
      {
        title: 'Dune: Hành Tinh Cát - Phần 2',
        slug: 'dune-part-two',
        description:
          'Paul Atreides hợp nhất với Chani và người Fremen trong hành trình báo thù những kẻ đã hủy hoại gia tộc mình.',
        director: 'Denis Villeneuve',
        cast: [
          'Timothée Chalamet',
          'Zendaya',
          'Rebecca Ferguson',
          'Javier Bardem',
          'Austin Butler',
        ],
        genres: ['Khoa học viễn tưởng', 'Hành động', 'Phiêu lưu'],
        duration: 155,
        releaseDate: new Date('2024-03-01'),
        status: 'now_showing',
        posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=Way9Dexny3w',
        rating: 8.8,
      },
      {
        title: 'Những Mảnh Ghép Cảm Xúc 2',
        slug: 'inside-out-2',
        description:
          'Riley bước vào tuổi dậy thì và trung tâm điều khiển cảm xúc chào đón những vị khách mới đầy bất ngờ.',
        director: 'Kelsey Mann',
        cast: [
          'Amy Poehler',
          'Maya Hawke',
          'Kensington Tallman',
          'Phyllis Smith',
          'Lewis Black',
        ],
        genres: ['Hoạt hình', 'Gia đình', 'Hài hước'],
        duration: 96,
        releaseDate: new Date('2024-06-14'),
        status: 'now_showing',
        posterUrl: 'https://image.tmdb.org/t/p/w500/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=LEjhY15eCx0',
        rating: 8.5,
      },
      {
        title: 'Oppenheimer',
        slug: 'oppenheimer',
        description:
          'Câu chuyện về nhà vật lý lý thuyết J. Robert Oppenheimer và vai trò của ông trong việc phát triển vũ khí hạt nhân.',
        director: 'Christopher Nolan',
        cast: [
          'Cillian Murphy',
          'Emily Blunt',
          'Matt Damon',
          'Robert Downey Jr.',
          'Florence Pugh',
        ],
        genres: ['Tiểu sử', 'Chính kịch', 'Lịch sử'],
        duration: 150,
        releaseDate: new Date('2023-07-21'),
        status: 'now_showing',
        posterUrl: 'https://www.themoviedb.org/t/p/w1280/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=uYPbbksJxIg',
        rating: 8.9,
      },
      {
        title: 'Deadpool & Wolverine',
        slug: 'deadpool-and-wolverine',
        description:
          'Wade Wilson hợp tác bất đắc dĩ cùng Wolverine trong chuyến du hành đa vũ trụ đầy kịch tính và hài hước.',
        director: 'Shawn Levy',
        cast: ['Ryan Reynolds', 'Hugh Jackman', 'Emma Corrin', 'Matthew Macfadyen'],
        genres: ['Hành động', 'Hài hước', 'Siêu anh hùng'],
        duration: 128,
        releaseDate: new Date('2024-07-26'),
        status: 'now_showing',
        posterUrl: 'https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=73_1biulkYk',
        rating: 8.3,
      },
      {
        title: 'Người Nhện: Du Hành Vũ Trụ Nhện',
        slug: 'spider-man-across-the-spider-verse',
        description:
          'Miles Morales bị cuốn qua đa vũ trụ và đối mặt với đội ngũ Người Nhện bảo vệ sự tồn tại của các thực tại.',
        director: 'Joaquim Dos Santos, Kemp Powers, Justin K. Thompson',
        cast: ['Shameik Moore', 'Hailee Steinfeld', 'Brian Tyree Henry', 'Oscar Isaac'],
        genres: ['Hoạt hình', 'Hành động', 'Phiêu lưu'],
        duration: 140,
        releaseDate: new Date('2023-06-02'),
        status: 'now_showing',
        posterUrl: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=cqGjhVJWtEg',
        rating: 9.0,
      },
      {
        title: 'Kung Fu Panda 4',
        slug: 'kung-fu-panda-4',
        description:
          'Gấu Po phải tìm kiếm người kế vị danh hiệu Thần Long Đại Hiệp trước khi đối đầu phù thủy Tắc Kè Hoa.',
        director: 'Mike Mitchell',
        cast: [
          'Jack Black',
          'Awkwafina',
          'Viola Davis',
          'Dustin Hoffman',
          'Bryan Cranston',
        ],
        genres: ['Hoạt hình', 'Hành động', 'Hài hước'],
        duration: 95,
        releaseDate: new Date('2024-03-08'),
        status: 'now_showing',
        posterUrl: 'https://image.tmdb.org/t/p/w500/kDp1vUBnMpe8ak4rjgl3cLELqjU.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=_inKs4eeHiI',
        rating: 7.9,
      },
      {
        title: 'Avatar: Dòng Chảy Của Nước',
        slug: 'avatar-the-way-of-water',
        description:
          'Gia đình Jake Sully rời bỏ rừng rậm để tìm nơi trú ẩn tại vùng biển Pandora và bảo vệ bộ tộc mới.',
        director: 'James Cameron',
        cast: [
          'Sam Worthington',
          'Zoe Saldaña',
          'Sigourney Weaver',
          'Stephen Lang',
          'Kate Winslet',
        ],
        genres: ['Khoa học viễn tưởng', 'Phiêu lưu', 'Hành động'],
        duration: 155,
        releaseDate: new Date('2027-01-15'),
        status: 'coming_soon',
        posterUrl: 'https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=d9MyW72ELq0',
        rating: 8.2,
      },
      {
        title: 'Wicked: Phần Một',
        slug: 'wicked-part-one',
        description:
          'Tình bạn kỳ diệu giữa Elphaba và Glinda tại vùng đất Oz trước khi họ trở thành hai phù thủy đối lập.',
        director: 'Jon M. Chu',
        cast: [
          'Cynthia Erivo',
          'Ariana Grande',
          'Jonathan Bailey',
          'Jeff Goldblum',
          'Michelle Yeoh',
        ],
        genres: ['Âm nhạc', 'Kỳ ảo', 'Chính kịch'],
        duration: 145,
        releaseDate: new Date('2027-01-22'),
        status: 'coming_soon',
        posterUrl: 'https://image.tmdb.org/t/p/w500/c5Tqxeo1UpBvnAc3csUm7j3hlQl.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=6COmYeLsz4c',
        rating: 8.4,
      },
      {
        title: 'Godzilla x Kong: Đế Chế Mới',
        slug: 'godzilla-x-kong-the-new-empire',
        description:
          'Hai quái thú huyền thoại phải hợp lực trước mối đe dọa khổng lồ ẩn sâu bên trong Trái Đất Rỗng.',
        director: 'Adam Wingard',
        cast: ['Rebecca Hall', 'Brian Tyree Henry', 'Dan Stevens', 'Kaylee Hottle'],
        genres: ['Hành động', 'Khoa học viễn tưởng', 'Quái vật'],
        duration: 115,
        releaseDate: new Date('2027-02-05'),
        status: 'coming_soon',
        posterUrl: 'https://image.tmdb.org/t/p/w500/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=lV1OOlGwExM',
        rating: 7.8,
      },
      {
        title: 'Võ Sĩ Giác Đấu II',
        slug: 'gladiator-ii',
        description:
          'Lucius bước vào đấu trường La Mã cổ đại để giành lại danh dự và tương lai cho đế chế đang suy tàn.',
        director: 'Ridley Scott',
        cast: [
          'Paul Mescal',
          'Pedro Pascal',
          'Denzel Washington',
          'Connie Nielsen',
          'Joseph Quinn',
        ],
        genres: ['Hành động', 'Chính kịch', 'Lịch sử'],
        duration: 148,
        releaseDate: new Date('2027-02-14'),
        status: 'coming_soon',
        posterUrl: 'https://www.themoviedb.org/t/p/w1280/2cxhvwyEwRlysAmRH4iodkvo0z5.jpg',
        trailerUrl: 'https://www.youtube.com/watch?v=4rgYUipGJNo',
        rating: 8.1,
      },
    ]);

    // 3. Seed 3 phòng chiếu
    const [roomStandard, roomImax, roomBoutique] = await Room.insertMany([
      {
        name: 'Phòng 1 - Standard',
        rows: 8,
        cols: 10,
        vipRows: ['E', 'F'],
        normalPrice: 75000,
        vipPrice: 105000,
      },
      {
        name: 'Phòng 2 - IMAX',
        rows: 10,
        cols: 12,
        vipRows: ['F', 'G', 'H'],
        normalPrice: 95000,
        vipPrice: 135000,
      },
      {
        name: 'Phòng 3 - Boutique',
        rows: 6,
        cols: 8,
        vipRows: ['D', 'E'],
        normalPrice: 85000,
        vipPrice: 120000,
      },
    ]);

    // 4. Seed 18 suất chiếu trong hôm nay và 2 ngày tới (đảm bảo không chồng giờ cùng phòng)
    const nowShowingMovies = movies.slice(0, 6);
    const rooms = [roomStandard, roomImax, roomBoutique];
    const roomTimeSlots = [
      [
        { hour: 9, minute: 30 },
        { hour: 14, minute: 0 },
      ],
      [
        { hour: 10, minute: 30 },
        { hour: 15, minute: 30 },
      ],
      [
        { hour: 13, minute: 0 },
        { hour: 19, minute: 0 },
      ],
    ];
    const sampleSeatPools = [
      ['C4', 'C5', 'E5'],
      ['B3', 'B4', 'F4'],
      ['A2', 'A3', 'D4', 'D5'],
      ['C6', 'C7', 'E3', 'E4'],
      ['B5', 'B6', 'D2', 'D3', 'E6'],
    ];

    const showtimeDocs = [];
    const now = new Date();
    const roundUpFiveMinutes = (ms) => new Date(Math.ceil(ms / 300_000) * 300_000);
    let movieCounter = 0;

    for (let dayOffset = 0; dayOffset < 3; dayOffset += 1) {
      for (let roomIndex = 0; roomIndex < rooms.length; roomIndex += 1) {
        const room = rooms[roomIndex];
        const slots = roomTimeSlots[roomIndex];
        let previousEndTime = null;

        for (let slotIndex = 0; slotIndex < slots.length; slotIndex += 1) {
          const movie = nowShowingMovies[movieCounter % nowShowingMovies.length];
          const { hour, minute } = slots[slotIndex];
          let startTime = buildFutureDate(dayOffset, hour, minute);

          if (dayOffset === 0) {
            const minLeadMs = now.getTime() + (45 + roomIndex * 15) * 60_000;
            const minSlotStart = previousEndTime
              ? roundUpFiveMinutes(Math.max(minLeadMs, previousEndTime.getTime() + 15 * 60_000))
              : roundUpFiveMinutes(minLeadMs);
            if (startTime < minSlotStart) {
              startTime = minSlotStart;
            }
          }

          const endTime = new Date(startTime.getTime() + (movie.duration + 15) * 60 * 1000);
          previousEndTime = endTime;
          const bookedSeats =
            dayOffset === 1 && roomIndex === 0 && slotIndex === 0
              ? ['C4', 'C5', 'E5']
              : dayOffset === 2 && roomIndex === 1 && slotIndex === 1
                ? ['B3', 'B4', 'F4']
                : sampleSeatPools[movieCounter % sampleSeatPools.length];

          showtimeDocs.push({
            movieId: movie._id,
            roomId: room._id,
            startTime,
            endTime,
            bookedSeats,
          });

          movieCounter += 1;
        }
      }
    }

    const showtimes = await Showtime.insertMany(showtimeDocs);

    // 5. Seed 2 mã giảm giá
    await Coupon.insertMany([
      {
        code: 'CINEMA10',
        discountPercent: 10,
        maxDiscount: 30000,
        expiresAt: buildFutureDate(30, 23, 59),
        isActive: true,
      },
      {
        code: 'VIP20',
        discountPercent: 20,
        maxDiscount: 60000,
        expiresAt: buildFutureDate(30, 23, 59),
        isActive: true,
      },
    ]);

    // 6. Seed 2 đơn Booking mẫu gắn với sampleUser
    const firstSampleShowtime = showtimes[6];
    const secondSampleShowtime = showtimes[15];

    await Booking.insertMany([
      {
        bookingCode: 'BK20260001',
        userId: sampleUser._id,
        showtimeId: firstSampleShowtime._id,
        seats: [
          { code: 'C4', type: 'normal', price: 75000 },
          { code: 'C5', type: 'normal', price: 75000 },
          { code: 'E5', type: 'vip', price: 105000 },
        ],
        couponCode: 'CINEMA10',
        discountAmount: 25500,
        totalPrice: 229500,
        status: 'confirmed',
      },
      {
        bookingCode: 'BK20260002',
        userId: sampleUser._id,
        showtimeId: secondSampleShowtime._id,
        seats: [
          { code: 'B3', type: 'normal', price: 95000 },
          { code: 'B4', type: 'normal', price: 95000 },
          { code: 'F4', type: 'vip', price: 135000 },
        ],
        couponCode: null,
        discountAmount: 0,
        totalPrice: 325000,
        status: 'confirmed',
      },
    ]);

    console.log('Seeded Mini Cinema database successfully!');
    console.log('Accounts:');
    console.log('  Admin: admin@cinema.vn / 123456');
    console.log('  User : user@cinema.vn / 123456');
    console.log(`Stats: 10 movies, 3 rooms, ${showtimes.length} showtimes, 2 coupons, 2 bookings`);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedData();