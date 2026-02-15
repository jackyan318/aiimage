import { Router } from 'express';
import { GenerationController } from '../controllers/generation.controller';

const router = Router();
const generationController = new GenerationController();

router.post('/avatar', generationController.generateAvatar);
router.post('/meme', generationController.generateMeme);
router.get('/history', generationController.getHistory);
router.get('/:id', generationController.getById);
router.delete('/:id', generationController.deleteGeneration);

export default router;
