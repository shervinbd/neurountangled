// The debrief of each quiz patient, in the order of CASES. most: the finding that mattered most. key: its place in the list of signs, or null when it is something absent.
// skill: front, back or small, for "Practice this next". to: where to see this stroke again. What else it could have been is x in CASES.
export const DEBRIEFS = [
  { skill: 'front', key: 1, most: 'Short, effortful speech with good understanding, in someone whose leg is stronger than the arm. Together they point to the front part of the left middle cerebral territory.', to: ['stroke-syndromes/broca'] },
  { skill: 'back', key: 2, most: 'The patient can write but cannot read. With the right half of the view gone, that places the infarct at the back of the left brain, in the posterior cerebral territory.', to: ['stroke-syndromes/alexia'] },
  { skill: 'front', key: 0, most: 'The leg is as weak as the arm, on top of neglect. Cortex and internal capsule are both hit, so the clot sits before the deep branches.', to: ['stroke-syndromes/mca-right'] },
  { skill: 'back', key: 2, most: 'Pain and temperature are lost on the right face and the left body. That crossed pattern points to the side of the medulla.', to: ['stroke-syndromes/wallenberg'] },
  { skill: 'front', key: 0, most: 'The leg is weak and the arm is not. The leg area lies on the inner surface of the brain, which the anterior cerebral artery feeds.', to: ['stroke-syndromes/aca'] },
  { skill: 'back', key: 2, most: 'Sudden deafness in the right ear, with a weak face on the same side. The inner ear usually gets its blood from the AICA.', to: ['eye-movements'] },
  { skill: 'back', key: 0, most: 'The eyes still move up and down. The patient is awake, the midbrain works, and the front of the pons has failed on both sides.', to: ['stroke-syndromes/locked-in'] },
  { skill: 'small', key: 2, most: 'Half of the view is gone and one side is weak, but there is no neglect. One small deep area holds both the motor fibers and the optic tract.', to: ['stroke-syndromes/acha'] },
  { skill: 'front', key: 0, most: 'Fluent speech that makes little sense, in someone with normal strength. That points to the lower division of the left middle cerebral artery.', to: ['stroke-syndromes/wernicke'] },
  { skill: 'back', key: 1, most: 'The eyes cannot move up or down. With sleepiness and lost memory, that points to the inner thalamus on both sides.', to: ['stroke-syndromes/percheron'] },
  { skill: 'back', key: 1, most: 'The left arm and leg are clumsy, and hearing is normal. Clumsy limbs point to the cerebellum on the same side. Normal hearing makes the AICA less likely, but some AICA strokes spare it.', to: ['eye-movements'] },
  { skill: 'small', key: null, most: 'What is absent. Face, arm and leg are equally weak, with no neglect and no loss of vision, so the cortex is spared.', to: ['stroke-syndromes/pure-motor'] },
  { skill: 'back', key: 2, most: 'The tongue points to the right, and the left arm and leg are weak. A tongue that points away from the weak limbs puts the infarct in the medulla.', to: ['stroke-syndromes/dejerine'] },
  { skill: 'front', key: 0, most: 'The leg is stronger than the arm, although all the cortical signs are there. The capsule kept its blood, so the clot lies past the deep branches.', to: ['stroke-syndromes/mca-right'] },
  { skill: 'small', key: 0, most: 'One side is numb and nothing else is wrong. The outer thalamus relays feeling from the whole opposite side.', to: ['stroke-syndromes/pure-sensory'] },
  { skill: 'back', key: 3, most: 'Slurred speech and clumsy left limbs, without vertigo. That favors the upper cerebellum over the lower.', to: ['stroke-syndromes/sca'] },
];
