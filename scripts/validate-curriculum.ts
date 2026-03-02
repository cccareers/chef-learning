import { listLessonsForTrack, validateCurriculumStructure } from '../app/lib/learning/curriculum';

async function main() {
  await validateCurriculumStructure();
  const lessons = await listLessonsForTrack('js-ts');
  console.log(`Validated curriculum. Found ${lessons.length} js-ts lesson(s).`);
}

main().catch((error) => {
  console.error('Curriculum validation failed:', error);
  process.exit(1);
});
