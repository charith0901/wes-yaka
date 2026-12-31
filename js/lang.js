const STORE_KEY = 'wesyaka.language';

const si = {
  'game.name': 'වෙස් යකා',
  'game.tagline': 'අපි අතරේ යකෙක් ඉන්නවා',
  'game.pageTitle': 'වෙස් යකා | අපි අතරේ යකෙක් ඉන්නවා',

  'menu.host': 'කාමරයක් හදන්න',
  'menu.join': 'කෝඩ් එකෙන් එකතු වෙන්න',
  'menu.start': 'පටන් ගන්න',
  'menu.solo': 'තනියම පුරුදු වෙන්න',
  'menu.help': 'සෙල්ලම් කරන හැටි',
  'menu.settings': 'සැකසුම්',
  'menu.back': 'ආපහු',
  'menu.close': 'වහන්න',
  'menu.ok': 'හරි',
  'menu.cancel': 'එපා',
  'menu.name': 'ඔබේ නම',
  'menu.defaultName': 'යාළුවා',
  'menu.code': 'කාමරේ කෝඩ් එක',
  'menu.joinGo': 'එකතු වෙන්න',
  'menu.players': 'කී දෙනෙක්ද?',
  'menu.connecting': 'සම්බන්ධ වෙනවා…',
  'menu.loading': 'ටිකක් ඉන්න…',
  'menu.rotate': 'ෆෝන් එක හරවන්න',
  'menu.fullscreen': 'මුළු තිරයටම',

  'lobby.share': 'ලින්ක් එක යවන්න',
  'lobby.shareText': 'වෙස් යකා සෙල්ලම් කරමු! කෝඩ් එක: {code}',
  'lobby.waitPlayers': 'තව අය එනකම් ඉන්න',
  'lobby.waitHost': 'කාමරේ හදපු කෙනා පටන් ගන්නකම් ඉන්න',
  'lobby.addBot': 'බොට් කෙනෙක් දාන්න',
  'lobby.removeBot': 'බොට්ව අයින් කරන්න',
  'lobby.pick': 'ඔබේ චරිතය තෝරන්න',
  'lobby.taken': 'තව කෙනෙක් අරන්',
  'lobby.you': 'ඔබ',
  'lobby.host': 'කාමරේ හදපු කෙනා',
  'lobby.bot': 'බොට්',
  'lobby.empty': 'හිස්',

  'role.adura': 'ඇදුරා',
  'role.madinna': 'මදින්නා',
  'role.drummer': 'බෙර වාදකයා',
  'role.fisher': 'ධීවරයා',
  'role.tuk': 'ත්‍රීවීල් මල්ලි',
  'role.achchi': 'ආච්චි',
  'ability.adura': 'දුම් ගහලා බලන්න, මෙතන කවුරුහරි වෙස් මාරු කළාද කියලා',
  'ability.madinna': 'කඹෙන් උඩ ජනේලවලට නගින්න පුළුවන්',
  'ability.drummer': 'බෙර ගහද්දි ළඟ ඉන්න යාළුවෝ වේගෙන් දුවනවා',
  'ability.fisher': 'දැල ගහලා යකාව හෙමින් කරන්න පුළුවන්',
  'ability.tuk': 'බඩු තුනක් අරන් යන්න පුළුවන්',
  'ability.achchi': 'මිරිස් කුඩු ගහලා යකාව නවත්තන්න පුළුවන්',

  'yaka.mahasona': 'මහසෝනා',
  'yaka.riri': 'රීරි යකා',
  'yaka.mohini': 'මෝහිනී',
  'yakaAbility.mahasona': 'වේගෙන් ඇවිත් දොරවල් කඩනවා',
  'yakaAbility.riri': 'අලුත් අඩි පාරවල් පේනවා',
  'yakaAbility.mohini': 'එක පාරකට එක බිත්තියක් හරහා යනවා',

  'mask.naga': 'නාග',
  'mask.gurulu': 'ගුරුළු',
  'mask.mayura': 'මයුර',
  'mask.gini': 'ගිනි',
  'mask.maru': 'මරු',
  'mask.ratnakuta': 'රත්නකූට',

  'reveal.villager': 'ඔබ ගම්වැසියෙක්',
  'reveal.yaka': 'ඔබයි යකා!',
  'reveal.villagerGoal': 'වෙස් මුහුණු හොයලා බිම්ගෙය අරින්න',
  'reveal.yakaGoal': 'අහු නොවී හැමෝවම අල්ලගන්න',

  'result.villagers': 'ගම්මු දිනුවා!',
  'result.yaka': 'යකා දිනුවා!',
  'result.escaped': '{count} දෙනෙක් බිම්ගෙට ආවා',
  'result.escapedOne': 'එක්කෙනෙක් බිම්ගෙට ආවා',
  'result.allCaught': 'යකා හැමෝවම අල්ලගත්තා',
  'result.cellarEmpty': 'කවුරුවත් බිම්ගෙට ආවේ නෑ',
  'result.again': 'ආයෙ සෙල්ලම් කරමු',
  'result.menu': 'මුල් පිටුවට',
  'result.leave': 'කාමරෙන් යන්න',
  'result.yakaWas': 'යකා වුණේ {name}',

  'verb.take': 'ගන්න',
  'verb.place': 'දාන්න',
  'verb.open': 'අරින්න',
  'verb.close': 'වහන්න',
  'verb.light': 'පත්තු කරන්න',
  'verb.free': 'බේරගන්න',
  'verb.climb': 'නගින්න',
  'verb.bell': 'සීනුව ගහන්න',
  'verb.hide': 'හංගන්න',
  'verb.catch': 'අල්ලගන්න',
  'verb.change': 'වෙස් මාරු කරන්න',
  'verb.well': 'ළිඳෙන් එන්න',

  'button.use': 'ගන්න හෝ අරින්න',
  'button.throw': 'විසි කරන්න',
  'button.ability': 'විශේෂ හැකියාව',
  'button.change': 'වෙස් මාරු කරන්න',
  'button.drop': 'බිම තියන්න',
  'button.run': 'දුවන්න',
  'button.chat': 'කෙටි පණිවිඩ',
  'button.voice': 'මයික් එක',
  'button.pause': 'නවත්තන්න',
  'button.slot': 'බඩු {number}',

  'chat.come': 'මෙහෙට එන්න!',
  'chat.foundMask': 'මට වෙස් මුහුණක් හම්බුණා!',
  'chat.run': 'දුවන්න!',
  'chat.thatIsYaka': 'මෙයා තමයි යකා!',
  'chat.notMe': 'මම නෙමෙයි!',
  'chat.saveMe': 'මාව බේරගන්න!',

  'vote.title': 'කාවද අටුවේ හිර කරන්නේ?',
  'vote.skip': 'කාවවත් එපා',

  'state.attic': 'ඔබව අට්ටාලේ හිර කළා',
  'state.atticHint': 'යාළුවෙක් එනකම් ඉන්න',
  'state.store': 'ඔබව අටුවේ හිර කළා',
  'state.firefly': 'ඔබ දැන් කණාමැදිරියෙක්',
  'state.fireflyHint': 'යාළුවන්ට පාර පෙන්නන්න',
  'state.well': 'ඔබව පැරද්දුවා',
  'state.wellHint': 'ළිඳෙන් ආයෙ එනවා',

  'toast.maskPlaced': '{mask} මුහුණ දැම්මා',
  'toast.wrongCarving': 'මේ මුහුණ මෙතනට හරියන්නේ නෑ',
  'toast.handsFull': 'අත් දෙකම පිරිලා',
  'toast.blackout': 'පහන් නිවුණා! බිම්ගෙට දුවන්න!',
  'toast.caught': 'යකා {name}ව අල්ලගත්තා',
  'toast.freed': '{name}ව බේරගත්තා',
  'toast.becameFirefly': '{name} කණාමැදිරියෙක් වුණා',
  'toast.litRoom': 'එළිය තියෙන කාමරේක වෙස් මාරු කරන්න බෑ',
  'toast.smokeYes': 'මෙතන කවුරුහරි වෙස් මාරු කළා!',
  'toast.smokeNo': 'මෙතන වෙස් මාරු කරලා නෑ',
  'toast.yakaBeaten': 'යකාව පැරද්දුවා! තත්පර 20කින් ආයෙ එනවා',
  'toast.yakaBack': 'යකා ළිඳෙන් ආවා!',
  'toast.bellUsed': 'සීනුව දැනටමත් ගහලා ඉවරයි',
  'toast.locked': '{name}ව අටුවේ හිර කළා',
  'toast.noLock': 'කාවවත් හිර කළේ නෑ',
  'toast.released': '{name} අටුවෙන් එළියට ආවා',
  'toast.minuteLeft': 'තව විනාඩියයි!',
  'toast.playerLeft': '{name} ගියා',
  'toast.playerJoined': '{name} ආවා',
  'toast.linkCopied': 'ලින්ක් එක කොපි වුණා',
  'toast.micBlocked': 'මයික් එකට අවසර දෙන්න',
  'toast.lowQuality': 'වේගෙන් යන්න පෙනුම අඩු කළා',
  'toast.needPlayers': 'අඩුම ගානේ හතර දෙනෙක් ඕන',

  'error.title': 'අයියෝ!',
  'error.wrongCode': 'ඒ කෝඩ් එකෙන් කාමරයක් නෑ',
  'error.roomFull': 'කාමරේ පිරිලා',
  'error.connection': 'සම්බන්ධ වෙන්න බැරි වුණා. ඉන්ටර්නෙට් එක බලලා ආයෙ උත්සාහ කරන්න.',
  'error.hostLeft': 'කාමරේ හදපු කෙනා ගියා. සෙල්ලම ඉවරයි.',
  'error.started': 'මේ කාමරේ සෙල්ලම පටන් අරන්',
  'error.browser': 'මේ බ්‍රවුසර් එකෙන් සෙල්ලම් කරන්න බෑ',

  'language.si': 'සිංහල',
  'language.en': 'English',
  'settings.language': 'භාෂාව',
  'settings.volume': 'සද්දේ',
  'settings.look': 'හැරෙන වේගය',
  'settings.quality': 'පෙනුම',
  'settings.auto': 'ඉබේම',
  'settings.low': 'අඩු',
  'settings.high': 'වැඩි',

  'pause.title': 'ටිකක් ඉන්න',
  'pause.resume': 'ආයෙ සෙල්ලමට',
  'pause.leave': 'සෙල්ලමෙන් යන්න',

  'help.find': 'හංගලා තියෙන වෙස් මුහුණු හොයන්න',
  'help.place': 'ගැළපෙන කැටයමට මුහුණ දාන්න',
  'help.lamp': 'පහන් පත්තු කරන්න. එළියේදී යකාට වෙස් මාරු කරන්න බෑ',
  'help.throw': 'යකාට තුන් පාරක් ගැහුවොත් යකා පරදිනවා',
  'help.free': 'අට්ටාලේ හිර වුණු යාළුවෝ බේරගන්න',
  'help.escape': 'පහන් නිවුණාම තත්පර 75න් බිම්ගෙට යන්න',
  'help.move': 'වම් ඇඟිල්ලෙන් යන්න',
  'help.look': 'දකුණු ඇඟිල්ලෙන් බලන්න',
  'help.moveKeys': 'W A S D වලින් යන්න',
  'help.lookMouse': 'මවුස් එකෙන් බලන්න',
  'help.useTouch': 'අත ලකුණ',
  'help.useKeys': 'E',
  'help.findMore': 'හතර දෙනෙක් නම් මුහුණු හතරයි, වැඩි නම් හයයි. හැම පාරම හංගන්නේ අලුත් තැන්වල. එක පාරකට බඩු දෙකක් අරන් යන්න පුළුවන්.',
  'help.placeMore': 'බිම්ගෙයි දොර තියෙන්නේ ගෙදර පිටිපස්සේ. මුහුණ අතට අරන්, ඒ වගේම කැටයම දිහා බලලා {use} ඔබන්න.',
  'help.lampMore': 'පහනක් තත්පර 40ක් පත්තු වෙනවා. හැබැයි කලින්ම වෙස් මාරු කරපු යකාට එළිය තියෙන කාමරේකටත් එන්න පුළුවන්.',
  'help.throwMore': 'මුට්ටි, පොල් අරන් විසි කරන්න. දැලයි මිරිස් කුඩුයි වැදුණත් ගණන්. පැරදුණු යකා තත්පර 20කින් ළිඳෙන් ආයෙ එනවා.',
  'help.freeMore': 'උඩ තට්ටුවේ අට්ටාලේ දොර ළඟ {use} ඔබාගෙන ඉන්න. දෙවෙනි පාරත් අහු වුණොත් කණාමැදිරියෙක් වෙනවා.',
  'help.escapeMore': 'අන්තිම මුහුණ දැම්මම යකාගේ ඇත්ත වෙස පේනවා. අන්තිමට එක ගම්වැසියෙක් හරි බිම්ගෙයි හිටියොත් ගම්මු දිනුවා.',
  'help.moveMore': 'තිරේ වම් පැත්තේ ඇඟිල්ල තියලා යන පැත්තට අදින්න. තව ඈතට ඇද්දොත් දුවනවා.',
  'help.lookMore': 'තිරේ දකුණු පැත්තේ ඇඟිල්ල අදින්න. ගන්න, විසි කරන්න බොත්තමුත් ඒ පැත්තේ.',
  'help.moveKeysMore': 'දුවන්න Shift ඔබාගෙන ඉන්න. ඊතල යතුරු වලිනුත් යන්න පුළුවන්.',
  'help.lookMouseMore': 'සෙල්ලම උඩ ක්ලික් කරලා මවුස් එක හොල්ලන්න. ගන්න E, විසි කරන්න F, විශේෂ හැකියාවට Q.',

  'room.hall': 'සාලය',
  'room.verandah': 'ඉස්තෝප්පුව',
  'room.courtyard': 'මැද මිදුල',
  'room.kitchen': 'කුස්සිය',
  'room.dining': 'කෑම කාමරය',
  'room.bedroom': 'නිදන කාමරය',
  'room.library': 'පොත් කාමරය',
  'room.store': 'ගබඩාව',
  'room.attic': 'අට්ටාලය',
  'room.cellar': 'බිම්ගෙය',
  'room.grainStore': 'අටුව',
  'room.yard': 'මිදුල',
  'room.well': 'ළිඳ',

  'bot.names': 'සුනිල්|කමලා|නිමල්|මාලනී|බන්ඩා|රෝසි|පියල්|නන්දා'
};

const en = {
  'game.name': 'Wes Yaka',
  'game.tagline': 'There is a yaka among us',
  'game.pageTitle': 'Wes Yaka | There is a yaka among us',

  'menu.host': 'Make a room',
  'menu.join': 'Join with a code',
  'menu.start': 'Start',
  'menu.solo': 'Practise alone',
  'menu.help': 'How to play',
  'menu.settings': 'Settings',
  'menu.back': 'Back',
  'menu.close': 'Close',
  'menu.ok': 'OK',
  'menu.cancel': 'Cancel',
  'menu.name': 'Your name',
  'menu.defaultName': 'Friend',
  'menu.code': 'Room code',
  'menu.joinGo': 'Join',
  'menu.players': 'How many players?',
  'menu.connecting': 'Connecting…',
  'menu.loading': 'One moment…',
  'menu.rotate': 'Turn your phone sideways',
  'menu.fullscreen': 'Full screen',

  'lobby.share': 'Send the link',
  'lobby.shareText': "Let's play Wes Yaka! Code: {code}",
  'lobby.waitPlayers': 'Waiting for more players',
  'lobby.waitHost': 'Waiting for the host to start',
  'lobby.addBot': 'Add a bot',
  'lobby.removeBot': 'Remove bot',
  'lobby.pick': 'Pick your character',
  'lobby.taken': 'Taken',
  'lobby.you': 'You',
  'lobby.host': 'Host',
  'lobby.bot': 'Bot',
  'lobby.empty': 'Empty',

  'role.adura': 'Adura',
  'role.madinna': 'Toddy tapper',
  'role.drummer': 'Drummer',
  'role.fisher': 'Fisherman',
  'role.tuk': 'Tuk-tuk malli',
  'role.achchi': 'Achchi',
  'ability.adura': 'Incense shows if someone changed form in this room',
  'ability.madinna': 'Climbs ropes to the upper windows',
  'ability.drummer': 'Drumming speeds up friends nearby',
  'ability.fisher': 'Throws a net that slows the yaka',
  'ability.tuk': 'Carries three items',
  'ability.achchi': 'Throws chilli powder to stun the yaka',

  'yaka.mahasona': 'Mahasona',
  'yaka.riri': 'Riri Yaka',
  'yaka.mohini': 'Mohini',
  'yakaAbility.mahasona': 'Charges and breaks doors',
  'yakaAbility.riri': 'Sees fresh footprints',
  'yakaAbility.mohini': 'Passes through one wall at a time',

  'mask.naga': 'Naga',
  'mask.gurulu': 'Gurulu',
  'mask.mayura': 'Mayura',
  'mask.gini': 'Gini',
  'mask.maru': 'Maru',
  'mask.ratnakuta': 'Ratnakuta',

  'reveal.villager': 'You are a villager',
  'reveal.yaka': 'You are the yaka!',
  'reveal.villagerGoal': 'Find the masks and open the cellar',
  'reveal.yakaGoal': 'Catch everyone without being found out',

  'result.villagers': 'The villagers win!',
  'result.yaka': 'The yaka wins!',
  'result.escaped': '{count} reached the cellar',
  'result.escapedOne': 'One villager reached the cellar',
  'result.allCaught': 'The yaka caught everyone',
  'result.cellarEmpty': 'Nobody reached the cellar',
  'result.again': 'Play again',
  'result.menu': 'Main menu',
  'result.leave': 'Leave the room',
  'result.yakaWas': 'The yaka was {name}',

  'verb.take': 'Take',
  'verb.place': 'Place',
  'verb.open': 'Open',
  'verb.close': 'Close',
  'verb.light': 'Light',
  'verb.free': 'Free',
  'verb.climb': 'Climb',
  'verb.bell': 'Ring the bell',
  'verb.hide': 'Hide',
  'verb.catch': 'Catch',
  'verb.change': 'Change form',
  'verb.well': 'Rise from the well',

  'button.use': 'Use',
  'button.throw': 'Throw',
  'button.ability': 'Ability',
  'button.change': 'Change form',
  'button.drop': 'Put down',
  'button.run': 'Run',
  'button.chat': 'Quick chat',
  'button.voice': 'Microphone',
  'button.pause': 'Pause',
  'button.slot': 'Item {number}',

  'chat.come': 'Come here!',
  'chat.foundMask': 'I found a mask!',
  'chat.run': 'Run!',
  'chat.thatIsYaka': 'This one is the yaka!',
  'chat.notMe': "It's not me!",
  'chat.saveMe': 'Save me!',

  'vote.title': 'Who goes in the grain store?',
  'vote.skip': 'No one',

  'state.attic': 'You are locked in the attic',
  'state.atticHint': 'Wait for a friend',
  'state.store': 'You are locked in the grain store',
  'state.firefly': 'You are a firefly now',
  'state.fireflyHint': 'Show your friends the way',
  'state.well': 'You were beaten',
  'state.wellHint': 'You will rise from the well',

  'toast.maskPlaced': '{mask} mask placed',
  'toast.wrongCarving': 'This mask does not fit here',
  'toast.handsFull': 'Your hands are full',
  'toast.blackout': 'The lamps are out! Run to the cellar!',
  'toast.caught': 'The yaka caught {name}',
  'toast.freed': '{name} is free',
  'toast.becameFirefly': '{name} became a firefly',
  'toast.litRoom': 'You cannot change form in a lit room',
  'toast.smokeYes': 'Someone changed form here!',
  'toast.smokeNo': 'Nobody changed form here',
  'toast.yakaBeaten': 'The yaka is beaten! Back in 20 seconds',
  'toast.yakaBack': 'The yaka rose from the well!',
  'toast.bellUsed': 'The bell has already been rung',
  'toast.locked': '{name} is locked in the grain store',
  'toast.noLock': 'Nobody was locked up',
  'toast.released': '{name} is out of the grain store',
  'toast.minuteLeft': 'One minute left!',
  'toast.playerLeft': '{name} left',
  'toast.playerJoined': '{name} joined',
  'toast.linkCopied': 'Link copied',
  'toast.micBlocked': 'Allow the microphone first',
  'toast.lowQuality': 'Graphics lowered to keep it smooth',
  'toast.needPlayers': 'You need at least four players',

  'error.title': 'Aiyo!',
  'error.wrongCode': 'There is no room with that code',
  'error.roomFull': 'The room is full',
  'error.connection': 'Could not connect. Check your internet and try again.',
  'error.hostLeft': 'The host left, so the match is over.',
  'error.started': 'This room has already started playing',
  'error.browser': 'This browser cannot run the game',

  'language.si': 'සිංහල',
  'language.en': 'English',
  'settings.language': 'Language',
  'settings.volume': 'Sound',
  'settings.look': 'Look speed',
  'settings.quality': 'Graphics',
  'settings.auto': 'Auto',
  'settings.low': 'Low',
  'settings.high': 'High',

  'pause.title': 'Paused for you',
  'pause.resume': 'Keep playing',
  'pause.leave': 'Leave the match',

  'help.find': 'Find the hidden masks',
  'help.place': 'Place each mask on its matching carving',
  'help.lamp': 'Light the lamps. The yaka cannot change form in the light',
  'help.throw': 'Three hits beat the yaka',
  'help.free': 'Free friends locked in the attic',
  'help.escape': 'When the lamps go out, reach the cellar in 75 seconds',
  'help.move': 'Left thumb to move',
  'help.look': 'Right thumb to look',
  'help.moveKeys': 'W A S D to move',
  'help.lookMouse': 'Mouse to look',
  'help.useTouch': 'the hand button',
  'help.useKeys': 'E',
  'help.findMore': 'Four players need 4 masks, more players need 6. They are hidden in new places every match. You can carry two things at a time.',
  'help.placeMore': 'The cellar door is at the back of the house. Hold a mask, look at the carving that matches it and press {use}.',
  'help.lampMore': 'A lamp burns for 40 seconds. But a yaka that has already changed can still walk into a lit room.',
  'help.throwMore': 'Pick up pots and coconuts and throw them. The net and chilli powder count as hits too. A beaten yaka rises from the well after 20 seconds.',
  'help.freeMore': 'Go upstairs to the attic door and hold down {use}. Anyone caught a second time becomes a firefly.',
  'help.escapeMore': 'The last mask makes the yaka show its true form. If even one villager is in the cellar at the end, the villagers win.',
  'help.moveMore': 'Put your thumb on the left side of the screen and drag. Drag further to run.',
  'help.lookMore': 'Drag on the right side of the screen. The take and throw buttons are on that side too.',
  'help.moveKeysMore': 'Hold Shift to run. The arrow keys work too.',
  'help.lookMouseMore': 'Click the game, then move the mouse. E to take, F to throw, Q for your ability.',

  'room.hall': 'Hall',
  'room.verandah': 'Verandah',
  'room.courtyard': 'Courtyard',
  'room.kitchen': 'Kitchen',
  'room.dining': 'Dining room',
  'room.bedroom': 'Bedroom',
  'room.library': 'Library',
  'room.store': 'Storeroom',
  'room.attic': 'Attic',
  'room.cellar': 'Cellar',
  'room.grainStore': 'Grain store',
  'room.yard': 'Yard',
  'room.well': 'Well',

  'bot.names': 'Sunil|Kamala|Nimal|Malani|Banda|Rosy|Piyal|Nanda'
};

export const strings = { si, en };
const listeners = new Set();
let current = readStored();

function readStored() {
  try {
    const saved = globalThis.localStorage?.getItem(STORE_KEY);
    return strings[saved] ? saved : 'si';
  } catch {
    return 'si';
  }
}

export function hasText(key) {
  return key in strings[current] || key in si;
}

export function t(key, params) {
  const text = strings[current][key] ?? si[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}

export function getLanguage() {
  return current;
}

export function setLanguage(code) {
  if (!strings[code] || code === current) return;
  current = code;
  try {
    globalThis.localStorage?.setItem(STORE_KEY, code);
  } catch {
    current = code;
  }
  listeners.forEach((listener) => listener(code));
}

export function onLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function botNames() {
  return t('bot.names').split('|');
}
