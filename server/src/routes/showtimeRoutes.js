import { Router } from 'express';
import {
  getShowtimes,
  getShowtimeById,
  getShowtimeSeats,
} from '../controllers/showtimePublicController.js';
import {
  getAdminShowtimes,
  createShowtime,
  deleteShowtime,
} from '../controllers/showtimeAdminController.js';
import { verifyToken, requireAdmin } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', getShowtimes);
router.get('/admin', verifyToken, requireAdmin, getAdminShowtimes);
router.get('/:id', getShowtimeById);
router.get('/:id/seats', getShowtimeSeats);
router.post('/', verifyToken, requireAdmin, createShowtime);
router.delete('/:id', verifyToken, requireAdmin, deleteShowtime);

export default router;
