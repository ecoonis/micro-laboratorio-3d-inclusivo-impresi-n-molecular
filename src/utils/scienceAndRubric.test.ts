import test from 'node:test';
import assert from 'node:assert/strict';
import {
  METHANE_CONSTANTS,
  CHALLENGE_CORRECT_ANSWERS,
  STATIONS_META,
  computeMethaneGeometry,
  calculateBondAngleDegrees,
  evaluateStation01Quiz,
  evaluateStation02FDM,
  evaluateStation03SLA,
  evaluateStation04Compare,
  evaluateStation05Challenge,
  calculateGlobalResults,
  validateParticipantForm,
  generateCertificateId,
} from './scienceAndRubric';

test('CH4 tetrahedral geometry has exact 109.5° bond angles and 1.09Å bond lengths', () => {
  const geo = computeMethaneGeometry(1);
  assert.equal(geo.carbonRadiusAngstrom, 0.77);
  assert.equal(geo.hydrogenRadiusAngstrom, 0.37);
  assert.equal(geo.bondLengthAngstrom, 1.09);
  assert.equal(geo.bondAngleDegrees, 109.5);
  assert.equal(geo.hydrogenPositions.length, 4);

  for (const h of geo.hydrogenPositions) {
    const dist = Math.sqrt(h.x * h.x + h.y * h.y + h.z * h.z);
    assert.ok(Math.abs(dist - METHANE_CONSTANTS.BOND_LENGTH_A) < 1e-6);
  }

  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const angle = calculateBondAngleDegrees(
        geo.hydrogenPositions[i],
        geo.hydrogenPositions[j]
      );
      assert.equal(Number(angle.toFixed(1)), 109.5);
    }
  }
});

test('Station 01, 02, and 03 microexercises score accurately', () => {
  assert.equal(evaluateStation01Quiz('capas_uv_vs_extrusion').points, 2);
  assert.equal(evaluateStation01Quiz('wrong').points, 0);

  assert.equal(evaluateStation02FDM('45').points, 2);
  assert.equal(evaluateStation02FDM('0').points, 0);

  assert.equal(evaluateStation03SLA('horizontal').points, 2);
  assert.equal(evaluateStation03SLA('vertical').points, 0);
});

test('Station 04 comparison awards 1 point per correct item up to 4 points', () => {
  const full = evaluateStation04Compare({
    'cmp-uv-layers': 'SLA',
    'cmp-microchannels': 'FDM',
    'cmp-staircase-supports': 'SLA',
    'cmp-tactile-contrast': 'FDM',
  });
  assert.equal(full.points, 4);

  const partial = evaluateStation04Compare({
    'cmp-uv-layers': 'SLA',
    'cmp-microchannels': 'SLA',
    'cmp-staircase-supports': 'SLA',
    'cmp-tactile-contrast': 'SLA',
  });
  assert.equal(partial.points, 2);
});

test('Station 05 structured questions score deterministically without AI and optional comments do not affect score', () => {
  const perfectNoComment = evaluateStation05Challenge({
    technology: 'SLA',
    q2a: '25-100 µm (SLA)',
    q2b: '45°',
    q3a: [
      'Carbono más grande (radio 0.77Å vs 0.37Å)',
      'Textura rugosa en carbono, liso en hidrógeno',
    ],
    q3b: 'Rotulación Braille',
    comments: '',
  });
  assert.equal(perfectNoComment.totalPoints, 6);
  assert.equal(perfectNoComment.passedChallenge, true);

  const perfectWithComment = evaluateStation05Challenge({
    technology: CHALLENGE_CORRECT_ANSWERS.technology,
    q2a: CHALLENGE_CORRECT_ANSWERS.q2a,
    q2b: CHALLENGE_CORRECT_ANSWERS.q2b,
    q3a: [...CHALLENGE_CORRECT_ANSWERS.q3a],
    q3b: CHALLENGE_CORRECT_ANSWERS.q3b,
    comments: 'Comentario opcional muy extenso o breve que no altera la rúbrica.',
  });
  assert.equal(perfectWithComment.totalPoints, 6);
  assert.equal(perfectNoComment.totalPoints, perfectWithComment.totalPoints);

  // Adding a wrong checkbox in 3A invalidates 3A
  const extraWrongCheckbox = evaluateStation05Challenge({
    technology: 'SLA',
    q2a: '25-100 µm (SLA)',
    q2b: '45°',
    q3a: [
      'Carbono más grande (radio 0.77Å vs 0.37Å)',
      'Textura rugosa en carbono, liso en hidrógeno',
      'Dejar soportes sin lijar sobre los átomos',
    ],
    q3b: 'Rotulación Braille',
    comments: '',
  });
  assert.equal(extraWrongCheckbox.q3aCorrect, false);
  assert.equal(extraWrongCheckbox.totalPoints, 5);
  assert.equal(extraWrongCheckbox.passedChallenge, true);

  const weak = evaluateStation05Challenge({
    technology: 'FDM',
    q2a: '0.1-0.3 mm con microcanales de 0.5 mm (FDM)',
    q2b: '0° (Horizontal)',
    q3a: ['Carbono más grande (radio 0.77Å vs 0.37Å)'],
    q3b: 'Rotulación Braille',
    comments: 'Intentando subir nota con comentario',
  });
  assert.equal(weak.totalPoints, 1);
  assert.equal(weak.passedChallenge, false);
});

test('Station 07 metadata shortTitle is Certificación', () => {
  assert.equal(STATIONS_META[7].code, '07');
  assert.equal(STATIONS_META[7].shortTitle, 'Certificación');
});

test('Global approval requires >=11/16 total AND >=4/6 in challenge', () => {
  const approved = calculateGlobalResults({
    station01: 2,
    station02: 2,
    station03: 1,
    station04: 3,
    station05: 4,
  });
  assert.equal(approved.totalScore, 12);
  assert.equal(approved.passedGlobal, true);

  const failedByChallenge = calculateGlobalResults({
    station01: 2,
    station02: 2,
    station03: 2,
    station04: 4,
    station05: 3,
  });
  assert.equal(failedByChallenge.totalScore, 13);
  assert.equal(failedByChallenge.passedChallenge, false);
  assert.equal(failedByChallenge.passedGlobal, false);

  const failedByTotal = calculateGlobalResults({
    station01: 0,
    station02: 2,
    station03: 0,
    station04: 2,
    station05: 6,
  });
  assert.equal(failedByTotal.totalScore, 10);
  assert.equal(failedByTotal.passedGlobal, false);
});

test('Participant form validation rejects invalid input and certificate ID is deterministic CH4-timestamp-hash', () => {
  const invalid = validateParticipantForm({
    fullName: 'A',
    email: 'correo-invalido',
    institution: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.institution);

  const valid = validateParticipantForm({
    fullName: 'Ana Sofía Morales',
    email: 'ana.morales@universidad.edu.co',
    institution: 'Universidad Nacional Inclusiva',
  });
  assert.equal(valid.valid, true);

  const certId1 = generateCertificateId('Ana Sofía Morales', 1733200000000);
  const certId2 = generateCertificateId('Ana Sofía Morales', 1733200000000);
  assert.equal(certId1, certId2);
  assert.match(certId1, /^CH4-1733200000000-[0-9A-F]{6}$/);
});
