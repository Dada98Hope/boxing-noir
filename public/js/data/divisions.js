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

export const NICKNAMES = 'Hammer,Ghost,Bricklayer,Showtime,Viper,Mule,Professor,Butcher,Lights Out,Stone,Razor,Machine,Quiet Man,Anvil,Southside,Undertow,Iceman,Bulldog,Tornado,Kid Trouble,Nightshift,Locksmith,Baker,Wolf,Cobra,Gravedigger,Prince,Tax Man,Wrecking Ball,Magic,Thunder,Saint,Sandman,Postman,Matador,Surgeon,Dynamite,Kingpin,Snake Eyes,Hurricane,Pitbull,Jackal,Mechanic,Outlaw,Steel,Bad News,Midnight,Rooster,Boilermaker,Ace,Tank,Lucky,Smoke,Cannonball,Whisper,Gentleman'.split(',');
