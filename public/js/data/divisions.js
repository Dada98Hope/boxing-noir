// Weight classes. `power` sets the blinds: heavier men, bigger punches (engine/bout.js).
export const DIVISIONS = [
  { id: 'fly', name: 'Flyweight', limit: '50.8 kg / 112 lb', power: 'light', pay: 0.7 },
  { id: 'bantam', name: 'Bantamweight', limit: '53.5 kg / 118 lb', power: 'light', pay: 0.75 },
  { id: 'feather', name: 'Featherweight', limit: '57.2 kg / 126 lb', power: 'light', pay: 0.85 },
  { id: 'light', name: 'Lightweight', limit: '61.2 kg / 135 lb', power: 'light', pay: 1.1 },
  { id: 'welter', name: 'Welterweight', limit: '66.7 kg / 147 lb', power: 'middle', pay: 1.3 },
  { id: 'middle', name: 'Middleweight', limit: '72.6 kg / 160 lb', power: 'middle', pay: 1.2 },
  { id: 'lheavy', name: 'Light heavyweight', limit: '79.4 kg / 175 lb', power: 'middle', pay: 1.1 },
  { id: 'cruiser', name: 'Cruiserweight', limit: '90.7 kg / 200 lb', power: 'heavy', pay: 0.9 },
  { id: 'heavy', name: 'Heavyweight', limit: 'over 90.7 kg / 200 lb', power: 'heavy', pay: 1.8 }
];
export const POWER_NOTE = {
  light: 'Quick hands, small blinds (1/2). Fights often go to the cards.',
  middle: 'Blinds start at 1/2 and rise to 1/3 in the second half.',
  heavy: 'Big punches, big blinds (1/3). Most fights end early.'
};
export const divisionOf = id => DIVISIONS.find(d => d.id === id);

export const NICKNAMES = 'Hammer,Ghost,Bricklayer,Showtime,Viper,Mule,Professor,Butcher,Lights Out,Stone,Razor,Machine,Quiet Man,Anvil,Southside,Undertow,Iceman,Bulldog,Tornado,Kid Trouble,Nightshift,Locksmith,Baker,Wolf,Cobra,Gravedigger,Prince,Tax Man,Wrecking Ball,Magic,Thunder,Saint,Sandman,Postman,Matador,Surgeon,Dynamite,Kingpin,Snake Eyes,Hurricane,Pitbull,Jackal,Mechanic,Outlaw,Steel,Bad News,Midnight,Rooster,Boilermaker,Ace,Tank,Lucky,Smoke,Cannonball,Whisper,Gentleman,Night Train,Slim,The Baron,Freight Train,Mad Dog,Sledge,Dockside,Silk,Velvet,Buzzsaw,Chainsaw,Crowbar,Switchblade,Jigsaw,Guillotine,Avalanche,Blizzard,Cyclone,Earthquake,Landslide,Tidal Wave,Monsoon,Wildfire,Volcano,Meteor,Comet,Eclipse,Lightning,Thunderbolt,Stormcloud,Panther,Tiger,Lion,Bear,Grizzly,Badger,Wolverine,Hornet,Scorpion,Mantis,Barracuda,Shark,Piranha,Hawk,Falcon,Eagle,Raven,Vulture,Mongoose,Rattlesnake,Mamba,Python,Gator,Bull,Ox,Stallion,Mustang,Ram,Rhino,Greyhound,Terrier,Alley Cat,Lynx,Jaguar,Duke,Count,Earl,Emperor,Czar,Sultan,Pharaoh,King,Viscount,Lord,Bishop,Deacon,Preacher,Reverend,Pope,Monk,Prophet,Angel,Devil,Demon,Phantom,Shadow,Specter,Nightmare,Boogeyman,Reaper,Undertaker,Executioner,Hangman,Judge,Jury,Lawyer,Sheriff,Marshal,Deputy,Warden,Convict,Bandit,Pirate,Gunslinger,Sniper,Assassin,Mercenary,Commander,Colonel,General,Sergeant,Captain,Admiral,Sailor,Miner,Welder,Blacksmith,Plumber,Carpenter,Roofer,Trucker,Taxi,Milkman,Fisherman,Farmer,Shepherd,Barber,Tailor,Cobbler,Chef,Doctor,Dentist,Pharmacist,Banker,Accountant,Teacher,Librarian,Architect,Engineer,Conductor,Maestro,Piano Man,Drummer,Jazz,Blues,Rock,Rocket,Missile,Torpedo,Bazooka,Shotgun,Trigger,Bullet,Bomber,Boom Boom,Bang Bang,Two Fists,Left Hook,Iron Jaw,Glass Eye,Granite,Marble,Concrete,Cement,Diamond,Gold Dust,Silver,Copper,Titanium,Flint,Cinder,Ember,Ice Water,Cold Blood,Pressure,Overtime,Payday,Jackpot,Double Down,All-In,Joker,Wildcard,High Roller,Poker Face,Bluff,Full House,River Man,Big Slick,Pocket Rockets,Problem,Trouble,Mayhem,Havoc,Chaos,Riot,Rampage,Fury,Venom,Poison,Toxic,Savage,Barbarian,Gladiator,Spartan,Viking,Samurai,Ronin,Ninja,Dragon,Phoenix,Titan,Giant,Goliath,Hercules,Atlas,Zeus,Apollo,Golden Boy,Pretty Boy,Baby Face,Handsome,Smiley,Happy,Cheerful,Sleepy,Lazy,Quicksilver,Flash,Turbo,Express,Bullet Train,Diesel,Piston,Juggernaut,Steamroller,Bulldozer,Forklift,Crane,Beanpole,Shorty,Tiny,Stretch,Professor Pain,Philosopher,Poet,Painter,Artist,Sculptor,Dancer,Tango,Waltz,Matinee,Main Event,Encore,Last Call,Closing Time,Sunrise,Moonlight,Midnight Oil,Uptown,Downtown,Eastside,Westside,Northside,Backstreet,Kid Lightning,Old Man River,Old School,Uncle,Papa,Grandpa,Cousin,Junior'.split(',');
