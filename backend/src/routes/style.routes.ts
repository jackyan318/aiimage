import { Router } from 'express';
import { StyleController } from '../controllers/style.controller';

const router = Router();
const styleController = new StyleController();

router.get('/', styleController.getAll);
router.get('/:id', styleController.getById);

export default router;
