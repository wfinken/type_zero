// The "Everyday" word pack: plain English, grouped by typing effort.
const list = (s) => s.trim().split(/\s+/)

export const EASY = list(`
acorn apple arrow atlas attic bacon badge baker beach berry bike bird biscuit boat bone book boot bread
brick bridge broom brush bucket cabin cake camel candle canoe card carpet castle chair chalk cheese cherry
chess clay cloud clover coat cobra comet coral couch crane crayon cup curtain daisy dance desk diary donut
door dragon dream drum duck eagle earth easel echo egg elbow engine envelope fable falcon farm feather fern
ferry fiddle fig fire flag flute fog forest fox frog garden ghost giraffe glove goat goose grape guitar
hammer harbor hat hazel hill honey horse hotel ice igloo ink iron island ivy jacket jam jelly jewel juice
jungle kayak kettle key king kite kitten koala lake lamp lantern lemon lily lion lizard lobster map maple
marble meadow melon mirror mitten moon moth museum napkin nest night noodle nut oak oar ocean olive onion
otter owl paint panda paper parrot peach pebble pencil penguin piano pickle pillow pizza planet plum pocket
pond potato puppet puzzle quail queen quilt rabbit radio rain raven ribbon river robot rocket roof rope
saddle sail salad sand scarf school seal shell ship shoe silver skate sled snow sofa soup spoon spring
squid star steam stone sugar sun swan table tea tent tiger toast tomato tower train tulip tunnel turtle
umbrella uncle valley vase velvet violin volcano wagon walnut water whale wheel whistle window wolf wood
yacht yard yarn yogurt zebra zipper`)

export const MEDIUM = list(`
accordion adventure afternoon airplane alphabet ambulance antelope apricot aquarium asteroid avalanche
backpack balcony bandage barbecue baseball bathtub beanstalk bedspread bicycle binoculars blanket
blizzard blueberry bookshelf boulevard bracelet breakfast broadcast bulldozer butterfly cabbage calendar
campfire cardboard carousel cartwheel caterpillar cathedral cauliflower champion chandelier chocolate
cinnamon clockwork coconut compass concert cornfield crossroad crocodile cucumber cupboard daffodil
daydream detective dinosaur dolphin doorbell dragonfly driftwood earthquake eggplant elephant elevator
emerald expedition festival fireplace firework flamingo flashlight football footprint fountain furniture
gargoyle gingerbread glacier goldfish grapefruit greenhouse gymnasium hamburger handkerchief harmonica
headlight hedgehog helicopter highway hurricane iceberg invisible jellyfish keyboard kangaroo ladybug
landslide lavender lemonade library lighthouse lightning lullaby magazine magician mailbox marathon
marmalade medicine midnight milkshake monument moonlight mosquito mountain mushroom necklace newspaper
nightfall notebook octopus omelette orchestra ostrich outside pancake parachute passenger peninsula
photograph pineapple pinwheel platform playground porcupine postcard pumpkin quicksand raindrop raspberry
restaurant riverbank rollercoaster runaway sailboat sandwich sapphire satellite saxophone scarecrow
scientist seashell shipwreck sidewalk skeleton skyscraper snowflake spaghetti spaceship starfish staircase
strawberry submarine suitcase sunflower sunrise surprise swimming teaspoon telephone telescope thunder
toothbrush tornado treasure triangle trombone trumpet typewriter vacation vanilla vegetable village
vineyard waterfall watermelon weekend wheelbarrow whirlpool wildflower windmill xylophone yesterday`)

export const HARD = list(`
acknowledgement administration advertisement archaeologist archipelago architecture astronomical
autobiography biodiversity bittersweet bureaucracy catastrophe championship choreography chrysanthemum
circumference claustrophobia commemorative communication concentration congratulations conscientious
constellation controversial correspondence cosmopolitan demonstration determination disappearance
documentary effortlessly electromagnetic encyclopedia entertainment enthusiastic environmental
exaggeration extraordinary extraterrestrial fluorescent grandparents gravitational handwriting
headquarters hippopotamus hypothetical illustration imagination immediately independence indestructible
international investigation kaleidoscope knowledgeable labyrinthine lightheaded magnificent
masterpiece mathematician meteorologist microscopic mischievous multiplication neighborhood nevertheless
opportunity palaeontology paraphernalia perpendicular philosophical phosphorescent photosynthesis
picturesque precipitation pronunciation questionnaire quintessential rambunctious reconnaissance
reconstruction refrigerator rhododendron silhouettes simultaneously sophisticated spontaneous
stratosphere subterranean surveillance synchronized technological temperature thermometer thunderstorm
transformation trigonometry troublesome unbelievable uncomfortable underestimate unforgettable
unpredictable ventriloquist vulnerability whimsical`)

export const BOSS = `
it came from the harbor
nobody told the mayor
the lighthouse is missing
run do not walk downtown
that is not a mountain
my car was parked there
the scientists were right
it only wanted a sandwich
close the beaches tonight
somebody wake the general
the bridge is out again
do not feed the monster
it is bigger than we thought
we should have left earlier
the ferry is not coming back
it has eaten the bus station
please remain mostly calm
there goes the opera house
it does not like the radio
the tide went out too far
send for the big typewriter
who left the volcano open
it learned how to swim
the last train has departed
everyone back in the subway
it is afraid of commas
the museum called it extinct
that was the good hotel
look what the storm dragged in
it followed the fishing boats
the power plant looks tasty
mind the tail on your way out
the monster has a cousin
there is no plan b
hold the line at the library
the pier was just repainted
it sneezed and we lost a park
this was a quiet town once
keep typing the city needs you
the sequel is already filming`.trim().split('\n')
