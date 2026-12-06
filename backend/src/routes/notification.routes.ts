import { Router } from 'express';
import {
  clearRead,
  deleteNotification,
  listNotifications,
  markAllRead,
  markRead,
} from '../controllers/notification.controller';
import { protect } from '../middlewares/auth';

const router = Router();

router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/', clearRead);
router.delete('/:id', deleteNotification);

export default router;
