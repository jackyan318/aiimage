import { Router } from 'express';
import { TemplateController } from '../controllers/template.controller';

const router = Router();
const templateController = new TemplateController();

router.get('/', templateController.getAll);
router.get('/category/:category', templateController.getByCategory);
router.get('/:id', templateController.getById);

export default router;
