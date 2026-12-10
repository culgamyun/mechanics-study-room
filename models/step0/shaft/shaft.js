import { mountStudy, showStudyError } from '../viewer.js';
import { assembly } from './assembly.js';

try {
  mountStudy({ parts: assembly, canExplode: true });
} catch {
  showStudyError();
}
