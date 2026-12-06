import { Router } from 'express';
import { deleteAttachment, downloadAttachment, uploadAttachment } from '../controllers/attachment.controller';
import { addSubtask, deleteSubtask, updateSubtask } from '../controllers/subtask.controller';
import {
  createTask,
  deleteTask,
  getStats,
  getTask,
  listTasks,
  updateFavorite,
  updateTask,
  updateTaskStatus,
} from '../controllers/task.controller';
import { uploadSingle } from '../config/storage';
import { protect } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';
import {
  createSubtaskSchema,
  createTaskSchema,
  favoriteSchema,
  statusSchema,
  updateSubtaskSchema,
  updateTaskSchema,
} from '../validators/task.validator';

const router = Router();

// Todas las rutas de tareas requieren autenticación
router.use(protect);

router.get('/', listTasks);
router.get('/stats', getStats);
router.post('/', validateBody(createTaskSchema), createTask);
router.get('/:id', getTask);
router.put('/:id', validateBody(updateTaskSchema), updateTask);
router.patch('/:id/status', validateBody(statusSchema), updateTaskStatus);
router.patch('/:id/favorite', validateBody(favoriteSchema), updateFavorite);
router.delete('/:id', deleteTask);

// Subtareas
router.post('/:id/subtasks', validateBody(createSubtaskSchema), addSubtask);
router.patch('/:id/subtasks/:subId', validateBody(updateSubtaskSchema), updateSubtask);
router.delete('/:id/subtasks/:subId', deleteSubtask);

// Archivos adjuntos (PDF, imágenes y documentos)
router.post('/:id/attachments', uploadSingle, uploadAttachment);
router.get('/:id/attachments/:attId', downloadAttachment);
router.delete('/:id/attachments/:attId', deleteAttachment);

export default router;
