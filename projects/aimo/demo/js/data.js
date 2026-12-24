/* All words and pictures the app uses. Edit this file to change the content.
   Wording rules: short, literal sentences, one idea at a time, and never "wrong". */
(function (root) {
  'use strict';

  const item = (id, name, hint, words) => ({ id, name, hint, img: id, words: [name].concat(words || []) });

  const INTERESTS = {
    animals: {
      name: 'Animals', img: 'elephant', ask: (n) => `Can you help me find my ${n} friend?`,
      items: [
        item('elephant', 'elephant', 'The elephant has a long trunk.'),
        item('rabbit', 'rabbit', 'The rabbit has long ears.', ['bunny']),
        item('horse', 'horse', 'The horse has four long legs.', ['pony']),
        item('cat', 'cat', 'The cat has pointy ears and says meow.', ['kitten', 'kitty']),
        item('dog', 'dog', 'The dog says woof.', ['puppy']),
        item('turtle', 'turtle', 'The turtle has a hard shell.', ['tortoise']),
        item('frog', 'frog', 'The frog is green and can jump.'),
        item('duck', 'duck', 'The duck has a beak and says quack.')
      ]
    },
    vehicles: {
      name: 'Things that go', img: 'bus', ask: (n) => `Can you help me find the ${n}?`,
      items: [
        item('car', 'car', 'The car has four wheels and is small.'),
        item('bus', 'bus', 'The bus is long and has many windows.'),
        item('bicycle', 'bicycle', 'The bicycle has two wheels.', ['bike']),
        item('airplane', 'plane', 'The plane has wings.', ['airplane', 'aeroplane']),
        item('rocket', 'rocket', 'The rocket goes up to space.'),
        item('fire-engine', 'fire engine', 'The fire engine is red and has a ladder.', ['fire truck']),
        item('tractor', 'tractor', 'The tractor has very big back wheels.'),
        item('sailboat', 'boat', 'The boat floats on water.', ['sailboat', 'ship'])
      ]
    },
    food: {
      name: 'Food', img: 'strawberry', ask: (n) => `Can you help me find the ${n}?`,
      items: [
        item('apple', 'apple', 'The apple is round and red.'),
        item('banana', 'banana', 'The banana is long and yellow.'),
        item('strawberry', 'strawberry', 'The strawberry is red with tiny seeds.'),
        item('carrot', 'carrot', 'The carrot is long and orange.'),
        item('cookie', 'cookie', 'The cookie is round and brown.', ['biscuit']),
        item('watermelon', 'watermelon', 'The watermelon is green outside and red inside.', ['melon']),
        item('grapes', 'grapes', 'The grapes are small and grow in a bunch.', ['grape']),
        item('cheese', 'cheese', 'The cheese is yellow and has holes.')
      ]
    },
    sky: {
      name: 'Sky and space', img: 'planet', ask: (n) => `Can you help me find the ${n}?`,
      items: [
        item('star', 'star', 'The star has five points.'),
        item('sun', 'sun', 'The sun is round and yellow.'),
        item('moon', 'moon', 'This moon is a thin, curved shape.'),
        item('rainbow', 'rainbow', 'The rainbow has many colours.'),
        item('planet', 'planet', 'This planet has a ring around it.', ['saturn']),
        item('cloud', 'cloud', 'The cloud is white and fluffy.'),
        item('snowflake', 'snowflake', 'The snowflake is blue and has six arms.', ['snow']),
        item('rocket', 'rocket', 'The rocket has a pointed top.')
      ]
    }
  };

  const FEELINGS = [
    { id: 'happy', name: 'happy', clue: 'My mouth is open and my cheeks are up.', words: ['happy', 'good', 'great', 'glad'],
      reply: 'You feel happy. Thank you for telling me.' },
    { id: 'sad', name: 'sad', clue: 'My mouth goes down and I have a tear.', words: ['sad', 'upset', 'unhappy'],
      reply: 'You feel sad. That is okay. I will stay here with you.' },
    { id: 'angry', name: 'angry', clue: 'My eyebrows push down.', words: ['angry', 'mad', 'cross'],
      reply: 'You feel angry. That is okay. A break can help.' },
    { id: 'scared', name: 'scared', clue: 'My eyes are wide and my eyebrows go up in the middle.', words: ['scared', 'afraid', 'worried'],
      reply: 'You feel scared. You can tell a grown-up near you.' },
    { id: 'surprised', name: 'surprised', clue: 'My mouth is a round shape.', words: ['surprised', 'shocked'],
      reply: 'You feel surprised. Thank you for telling me.' },
    { id: 'tired', name: 'tired', clue: 'My eyes are half closed.', words: ['tired', 'sleepy'],
      reply: 'You feel tired. You can have a break.' }
  ];

  /* Every choice is a good one. Eye contact, hugs and talking are never required. */
  const TALKS = [
    { ask: 'Someone says hello to us. What could we do?', mood: 'calm', choices: [
      { name: 'Wave', img: 'wave', words: ['wave'], say: 'We can wave. A wave means hello.', wave: true, mood: 'happy' },
      { name: 'Say “Hi”', img: 'speech', words: ['hi', 'hello', 'say hi'], say: 'We can say hi. One word is enough.', mood: 'happy' },
      { name: 'Smile', face: 'calm', words: ['smile'], say: 'We can smile. We do not have to talk.', mood: 'calm' },
      { name: 'Wait a bit', img: 'wait', words: ['wait'], say: 'We can wait until we feel ready.', mood: 'calm' } ] },
    { ask: 'A friend has a toy that I want. What could I do?', mood: 'calm', choices: [
      { name: 'Ask for a turn', img: 'speech', words: ['turn', 'ask for a turn', 'can i have'], say: 'I can say: Can I have a turn, please?', mood: 'happy' },
      { name: 'Play together', img: 'teddy', words: ['together', 'share', 'play'], say: 'I can say: Can we play together?', mood: 'happy' },
      { name: 'Wait', img: 'wait', words: ['wait'], say: 'I can wait. My turn will come later.', mood: 'calm' },
      { name: 'Ask a grown-up', img: 'grown-up', words: ['grown up', 'grown-up', 'adult', 'teacher'], say: 'I can ask a grown-up to help us.', mood: 'calm' } ] },
    { ask: 'It is too loud in here. What could help me?', mood: 'scared', choices: [
      { name: 'Wear headphones', img: 'headphones', words: ['headphones', 'headphone'], say: 'Headphones make it quieter. That feels better.', wear: 'headphones', mood: 'calm' },
      { name: 'Find a quiet room', img: 'house', words: ['quiet', 'room', 'leave', 'go home'], say: 'I can go to a quiet room.', mood: 'calm' },
      { name: 'Say “Too loud”', img: 'speech', words: ['too loud', 'loud'], say: 'I can say: It is too loud for me.', mood: 'calm' },
      { name: 'Hold my toy', img: 'teddy', words: ['toy', 'teddy', 'bear'], say: 'I can hold something soft. That can help.', mood: 'calm' } ] },
    { ask: 'My friend looks sad. What could I do?', mood: 'sad', choices: [
      { name: 'Ask “Are you okay?”', img: 'speech', words: ['okay', 'ok', 'ask'], say: 'I can say: Are you okay?', mood: 'calm' },
      { name: 'Sit nearby', img: 'sofa', words: ['sit', 'nearby', 'stay'], say: 'I can sit nearby. We can be quiet together.', mood: 'calm' },
      { name: 'Share a toy', img: 'teddy', words: ['share', 'toy', 'teddy'], say: 'I can share a toy with my friend.', mood: 'happy' },
      { name: 'Tell a grown-up', img: 'grown-up', words: ['grown up', 'grown-up', 'adult', 'teacher', 'tell'], say: 'I can tell a grown-up that my friend is sad.', mood: 'calm' } ] },
    { ask: 'Someone wants a hug, but I do not. What could I do?', mood: 'surprised', choices: [
      { name: 'Say “No, thank you”', img: 'speech', words: ['no', 'no thank you'], say: 'I can say: No, thank you. That is allowed.', mood: 'calm' },
      { name: 'High five', img: 'high-five', words: ['high five', 'five'], say: 'I can give a high five, if I want to.', wave: true, mood: 'happy' },
      { name: 'Wave', img: 'wave', words: ['wave'], say: 'I can wave from here.', wave: true, mood: 'happy' },
      { name: 'Step back', img: 'footprints', words: ['step back', 'move', 'back'], say: 'I can step back. I choose who touches me.', mood: 'calm' } ] }
  ];

  const BLOCKS = [
    { id: 'coral', name: 'red', words: ['red'] },
    { id: 'gold', name: 'yellow', words: ['yellow'] },
    { id: 'sky', name: 'blue', words: ['blue'] },
    { id: 'mint', name: 'green', words: ['green'] }
  ];

  /* How the avatar speaks and moves, so it can match the child. */
  const STYLES = {
    gentle:  { name: 'Quiet and gentle', about: 'I talk slowly and move a little.', mood: 'calm', rate: 0.8, pitch: 1.1, yes: ['Yes. That is the one.', 'You found it.'] },
    playful: { name: 'Bright and playful', about: 'I am bouncy and cheerful.', mood: 'happy', rate: 0.98, pitch: 1.3, yes: ['Yes! You found it!', 'Hooray! That is the one!'] },
    curious: { name: 'Curious', about: 'I like to look at how things work.', mood: 'surprised', rate: 0.9, pitch: 1.2, yes: ['Yes. You looked carefully.', 'You found it. Good looking.'] }
  };

  root.Data = { INTERESTS, FEELINGS, TALKS, BLOCKS, STYLES };
  if (typeof module !== 'undefined') module.exports = root.Data;
})(typeof window !== 'undefined' ? window : globalThis);
