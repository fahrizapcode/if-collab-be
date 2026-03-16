import { Router } from 'express';
import { usersController } from './users.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { upload } from '../../middleware/upload';
import { updateProfileSchema, searchUsersSchema } from './users.schema';

export const usersRouter = Router();

// PUBLIC ROUTES
usersRouter.get('/avatar/:id', usersController.getAvatar);

// PROTECTED ROUTES
usersRouter.use(authenticate);

usersRouter.get('/', validate(searchUsersSchema, 'query'), usersController.search);
usersRouter.patch('/profile', validate(updateProfileSchema), usersController.updateProfile);
usersRouter.post('/avatar', upload.single('avatar'), usersController.uploadAvatar);
