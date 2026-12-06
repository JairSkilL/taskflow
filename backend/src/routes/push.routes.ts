import { Router } from 'express';
import { z } from 'zod';
import { getKey, subscribe, test, unsubscribe } from '../controllers/push.controller';
import { protect } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

const router = Router();
router.use(protect);

const subscribeSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(10).max(100) }),
  timeZone: z.string().max(60).optional(),
});
const unsubscribeSchema = z.object({ endpoint: z.string().url().max(1000) });

router.get('/key', getKey);
router.post('/subscribe', validateBody(subscribeSchema), subscribe);
router.post('/unsubscribe', validateBody(unsubscribeSchema), unsubscribe);
router.post('/test', test);

export default router;
