/* Words, riddles and drawing ideas for the activity sheets (puzzles.js). No screens here.
   Rules for a new theme: plain words a child can say, letters only, 3 to 11 letters, at least six of 3 or 4 letters or the
   youngest readers will not get it, and no two words in a theme made of the same letters. `node test/activity.mjs` checks them. */
export const THEMES = Object.fromEntries(Object.entries({
  'On the farm': 'hen cow pig hay barn goat duck lamb horse sheep fence chick tractor rooster pumpkin scarecrow farmer donkey turkey harvest stable',
  'In the sea': 'fish crab seal clam wave sand whale shark squid coral shell turtle dolphin octopus seaweed starfish jellyfish lobster seahorse penguin tide',
  'At the park': 'run ball tree kite bike swing slide grass bench picnic frisbee squirrel playground sandbox path pond game friend scooter laugh',
  'Things to eat': 'egg jam pie rice corn soup bread apple pasta cheese banana carrot noodle pancake popcorn broccoli sandwich strawberry spaghetti blueberry pea',
  'Up in space': 'sun moon star Mars ship orbit comet earth planet rocket galaxy meteor Saturn Jupiter astronaut telescope satellite sky dark gravity',
  'Weather': 'sun hot ice rain snow wind cold cloud storm sunny foggy frost rainbow thunder puddle umbrella lightning blizzard snowflake breeze',
  'In the garden': 'bee bud ant seed leaf rose worm plant daisy petal tulip shovel flower ladybug sunflower butterfly vegetable gardener water soil',
  'At school': 'pen desk book math glue read paper pencil teacher eraser crayon library science backpack scissors homework classroom ruler bell quiz',
  'Around the house': 'bed rug cup door lamp sofa roof table chair clock window pillow kitchen blanket mirror bathtub bookshelf staircase toaster fork',
  'Wild animals': 'fox bat bear lion wolf deer zebra tiger moose monkey giraffe elephant kangaroo crocodile rhinoceros hedgehog raccoon otter camel hippo',
  'Things that go': 'car bus van jet boat bike truck train plane canoe subway ferry airplane bicycle ambulance helicopter submarine motorcycle rocket taxi',
  'Music time': 'sing drum song hum horn bell flute piano banjo violin guitar trumpet melody rhythm cymbals xylophone saxophone orchestra harp tap',
  'My body': 'leg arm toe hand nose knee foot elbow mouth thumb finger ankle muscle stomach shoulder eyebrow skeleton heart brain chin',
  'What to wear': 'hat cap tie sock coat boot shirt scarf jeans glove jacket mitten sweater pajamas sneakers raincoat sandals helmet belt button',
  'Fairy tales': 'elf hero king wand cape queen witch crown giant castle dragon wizard unicorn princess mermaid kingdom treasure adventure magic frog wish',
  'Bugs and small things': 'ant bee fly web moth worm snail beetle spider cricket ladybug mosquito dragonfly caterpillar grasshopper firefly wasp slug antenna cocoon',
  'At the beach': 'sun sea hat sand wave surf dock towel bucket shovel lifeguard seagull sandcastle sunscreen umbrella snorkel boat crab swim ocean',
  'Being kind': 'hug help kind nice share smile listen thank please gentle polite friend welcome patient generous thoughtful caring together care give',
  'Camping out': 'tent fire map logs camp hike stars woods bear flashlight sleeping campfire backpack canteen compass lantern marshmallow trail owl night',
  'Sports day': 'run jump ball goal team kick swim score coach tennis soccer hockey baseball basketball gymnastics champion trophy medal bat race',
}).map(([n, l]) => [n, l.toLowerCase().split(' ')]));

// [riddle, answer]. Answers are letters and spaces only, 12 at most.
export const RIDDLES = [
  ['What has hands but cannot clap?', 'a clock'], ['What gets wetter the more it dries?', 'a towel'], ['What has a neck but no head?', 'a bottle'], ['What has teeth but cannot bite?', 'a comb'], ['What goes up when rain comes down?', 'an umbrella'],
  ['What has many keys but opens no door?', 'a piano'], ['What has one eye but cannot see?', 'a needle'], ['What has legs but cannot walk?', 'a table'], ['What can you catch but never throw?', 'a cold'], ['What has words but never speaks?', 'a book'],
  ['What is full of holes but still holds water?', 'a sponge'], ['What goes up and never comes down?', 'your age'], ['What has ears but cannot hear?', 'corn'], ['What has a face and no eyes?', 'a clock'], ['What runs but never walks?', 'a river'],
  ['What is as big as an elephant but weighs nothing?', 'its shadow'], ['What do you find in the middle of water?', 'the letter t'], ['What has a bark but no bite?', 'a tree'], ['What travels the world but stays in a corner?', 'a stamp'], ['What has cities but no houses?', 'a map'],
  ['What gets bigger the more you take away?', 'a hole'], ['What kind of room has no doors?', 'a mushroom'], ['What do snowmen eat for breakfast?', 'snowflakes'], ['What is orange and sounds like a parrot?', 'a carrot'], ['Which animal can jump higher than a house?', 'any of them'],
  ['What do you call a sleeping dinosaur?', 'a dino snore'], ['What did zero say to eight?', 'nice belt'], ['What do cows read?', 'moospapers'], ['What has wheels and flies?', 'garbage'], ['What kind of tree fits in your hand?', 'a palm'],
  ['Where do sheep get their hair cut?', 'the baa baa'], ['What do you call a bear with no teeth?', 'a gummy bear'], ['What is a cat\'s favorite color?', 'purple'], ['What falls all winter and never gets hurt?', 'snow'], ['What gets sharper the more you use it?', 'your brain'],
  ['What says "moo" and gives milk?', 'cow'], ['What is yellow and shines all day?', 'sun'], ['What buzzes and makes honey?', 'bee'], ['What says "quack"?', 'duck'], ['What do you wear on your head?', 'hat'], ['What comes out at night and glows?', 'moon'], ['What hops and says "ribbit"?', 'frog'], ['What swims and has fins?', 'fish'], ['What says "oink"?', 'pig'], ['What twinkles in the night sky?', 'star'], ['What do you sleep in?', 'bed'], ['What do birds lay?', 'eggs'],
];

// One piece from each list makes a drawing idea. {n} becomes a small number.
export const DRAW = {
  who: ['a dragon', 'a robot', 'a very small elephant', 'a sleepy bear', 'a pirate cat', 'a friendly monster', 'an octopus', 'a superhero snail', 'a dinosaur', 'an astronaut', 'a penguin', 'a talking tree', 'a giant frog', 'a wizard mouse', 'a flying fish', 'a grandma robot', 'a unicorn', 'a snowman', 'a lion', 'a family of ducks'],
  has: ['with {n} eyes', 'with {n} legs', 'in a tall hat', 'with {n} balloons', 'in rain boots', 'with a very long tail', 'covered in spots', 'covered in stripes', 'with {n} arms', 'in funny glasses', 'with tiny wings', 'wearing a cape', 'with curly hair', 'holding {n} flowers', 'in a warm scarf'],
  does: ['baking a cake', 'riding a bike', 'playing the drums', 'eating noodles', 'flying a kite', 'reading a book', 'building a tower', 'having a picnic', 'dancing', 'washing the dishes', 'painting a fence', 'fixing a rocket', 'playing soccer', 'blowing bubbles', 'planting a garden', 'telling a joke', 'sailing a boat', 'looking for treasure'],
  where: ['on the moon', 'at the beach', 'in a castle', 'on top of a cloud', 'under the sea', 'in your kitchen', 'at school', 'in a treehouse', 'on a mountain', 'in the snow', 'in a jungle', 'at a birthday party', 'on a train', 'inside a volcano', 'at the zoo', 'in a tent'],
};

// What to add to a coloring picture, and what the winner of a game gets to do.
export const ADD = ['Add a hat.', 'Add a friend.', 'Add something that flies.', 'Add some food.', 'Add rain or snow.', 'Give everyone a name.', 'Add something funny.', 'Add your favorite toy.', 'Add yourself.', 'Add a house.', 'Add what they are saying.', 'Use only 4 colors.', 'Use your 3 favorite colors most.', 'Add a pattern to the ground.', 'Add a pet.', 'Make it nighttime.'];
export const WINNER = ['picks a song to dance to', 'picks the next game', 'tells a joke', 'gets a high five', 'picks an animal walk for everyone', 'chooses tonight\'s story', 'gives the other player a hug', 'does a victory dance', 'names a silly animal', 'picks a snack to share', 'goes second next time', 'makes a funny face', 'chooses a place for a walk', 'picks a color for the next game', 'gets to draw a crown on the page'];
export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'gray', 'black'];
// Rude words that random letters could spell, with each letter moved 13 places so they are not here to read.
const HIDE = 'nff nany ohz phz phag qvpx qnza qlxr snt shp shx uryy ubzb wrj xxx avt cbea cvff cbb encr frk fuvg fyhg gvg juber xvyy qvr qehax jrrq ena phag gheq obbo snpx puvax fcvp ahqr'.split(' ');
const RUDE = HIDE.map(w => w.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)));
export const rude = s => RUDE.some(w => s.toLowerCase().includes(w));
// Where they are, as [first letter, how many].
export const rudeAt = s => { const out = []; for (const w of RUDE) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) out.push([i, w.length]); return out; };
