import type { Router } from 'express';
import type { Deps } from '../types';
import { progressRoutes } from './progress.routes';
import { courseRoutes } from './courses.routes';
import { lessonRoutes } from './lessons.routes';
import { adminRoutes } from './admin.routes';

export function registerDomainRoutes(api: Router, deps: Deps): void {
  api.use('/progress', progressRoutes(deps));
  api.use('/courses', courseRoutes(deps));
  api.use('/lessons', lessonRoutes(deps));
  api.use('/admin', adminRoutes(deps));
}
