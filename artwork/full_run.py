#!/usr/bin/env python3
"""AETHRION full 7,777 run — Phase 2 completion.

Enumerates every base x trait combination (each base yields 1,500; 26 bases
give 39,000), pulls out the 27 Genesis One-of-One picks, then samples the
exact rarity counts (Common 4,000 / Rare 2,000 / Epic 1,000 / Legendary 600 /
Mythic 150) from the remaining pools with a fixed seed, so the run is
deterministic and reproducible. Token IDs are shuffled so rarities are mixed
across the range.

Images render as JPEG quality 92 at 1024x1024 (about 250-350 KB each, about
2.5 GB total) with one metadata JSON per token. Run with --dry-run to check
the pools and counts without rendering anything. The full render takes
roughly 30-45 minutes; run it detached (nohup) and watch full-run.log.
"""
import argparse
import glob
import json
import os
import random
import time

from PIL import Image, ImageDraw

from overlay import (AURAS, EFFECTS, EMBLEMS, ENERGIES, FRAMES, SIZE,
                     rarity_for, render_variant, variant_metadata)

HERE = os.path.dirname(os.path.abspath(__file__))
BASES_DIR = os.path.join(HERE, "bases")
OUT_DIR = os.path.join(HERE, "full-run")
IMAGES_DIR = os.path.join(OUT_DIR, "images")
METADATA_DIR = os.path.join(OUT_DIR, "metadata")

BASE_NAMES = {
    "base-01-crown": "Crowned Sentinel",
    "base-02-oracle": "Violet Oracle",
    "base-03-guardian": "Winged Guardian",
    "base-04-obsidian": "Obsidian Warden",
    "base-05-celestial": "Celestial Guardian",
    "base-06-circuit": "Circuit Sentinel",
    "base-07-vanguard": "Dark Vanguard",
    "base-08-mech-red": "Mech Red",
    "base-09-mech-blue": "Mech Blue",
    "base-10-mech-white": "Mech White",
    "base-11-mech-violet": "Mech Violet",
    "base-12-herald": "Herald",
    "base-13-bronze": "Bronze Warden",
    "base-14-seraph": "Seraph",
    "base-15-warlord": "Warlord",
    "base-16-shade": "Shade",
    "base-17-bastion": "Bastion",
    "base-18-sovereign": "Sovereign",
    "base-19-ronin": "Ronin",
    "base-20-lancer": "Lancer",
    "base-21-jumpjet": "Jumpjet",
    "base-22-aurum": "Aurum Sentinel",
    "base-23-whiteguard": "Whiteguard",
    "base-24-regent": "Regent",
    "base-25-zenith": "Zenith",
    "base-26-wraith": "Wraith",
    "base-27-throneking": "Throne King",
    "base-28-voidstar": "Void Star",
    "base-29-highpriest": "High Priest",
    "base-30-starwing": "Starwing",
    "base-31-starforge": "Starforge",
    "base-32-crimson": "Crimson",
    "base-33-spikemaw": "Spikemaw",
    "base-34-cityalien": "City Alien",
    "base-35-phoenix": "Phoenix",
    "base-36-abyss": "Abyss",
    "base-37-marble": "Marble",
    "base-38-assassin": "Assassin",
    "base-39-stormcaller": "Stormcaller",
    "base-40-frost": "Frost",
    "base-41-sentinelprime": "Sentinel Prime",
    "base-42-nightowl": "Night Owl",
    "base-43-ember": "Ember",
    "base-44-tide": "Tide",
    "base-45-ironclad": "Ironclad",
    "base-46-valkyrie": "Valkyrie",
    "base-47-warden": "Warden",
    "base-48-tempest": "Tempest",
    "base-49-vanguardprime": "Vanguard Prime",
    "base-50-eclipse": "Eclipse",
    "base-51-runeknight": "Rune Knight",
    "base-52-serpent": "Serpent",
    "base-53-juggernaut": "Juggernaut",
    "base-54-aurora": "Aurora",
    "base-55-dragon": "Dragon",
    "base-56-paladin": "Paladin",
    "base-57-reaper": "Reaper",
    "base-58-titan": "Titan",
    "base-59-griffin": "Griffin",
    "base-60-sentinelqueen": "Sentinel Queen",
    "base-61-warmachine": "War Machine",
    "base-62-voidwalker": "Void Walker",
    "base-63-kraken": "Kraken",
    "base-64-solarknight": "Solar Knight",
    "base-65-blade": "Blade",
    "base-66-moonpriestess": "Moon Priestess",
    "base-67-sphinx": "Sphinx",
    "base-68-frostgiant": "Frost Giant",
    "base-69-mechdragon": "Mech Dragon",
    "base-70-starqueen": "Star Queen",
    "base-71-pegasus": "Pegasus",
    "base-72-shadowking": "Shadow King",
    "base-73-goliath": "Goliath",
    "base-74-celestial": "Celestial",
    "base-75-phoenixqueen": "Phoenix Queen",
    "base-76-sentinelwolf": "Sentinel Wolf",
    "base-77-destroyer": "Destroyer",
    "base-78-eclipseknight": "Eclipse Knight",
    "base-79-minotaur": "Minotaur",
    "base-80-icequeen": "Ice Queen",
    "base-81-stalker": "Stalker",
    "base-82-thunderbird": "Thunderbird",
    "base-83-centaur": "Centaur",
    "base-84-emberqueen": "Ember Queen",
    "base-85-enforcer": "Enforcer",
    "base-86-nebula": "Nebula",
    "base-87-harpy": "Harpy",
    "base-88-stormking": "Storm King",
    "base-89-sentinelmech": "Sentinel Mech",
    "base-90-dawn": "Dawn",
    "base-91-chimera": "Chimera",
    "base-92-nightking": "Night King",
    "base-93-vanguardmech": "Vanguard Mech",
    "base-94-solarqueen": "Solar Queen",
    "base-95-basilisk": "Basilisk",
    "base-96-frostqueen": "Frost Queen",
    "base-97-ironguardian": "Iron Guardian",
    "base-98-lunar": "Lunar",
    "base-99-wyvern": "Wyvern",
    "base-100-sunking": "Sun King",
    "base-101-omegamech": "Omega Mech",
    "base-102-twilight": "Twilight",
    "base-103-cerberus": "Cerberus",
    "base-104-auroraqueen": "Aurora Queen",
    "base-105-colossus": "Colossus",
    "base-106-shadow": "Shadow",
    "base-107-hydra": "Hydra",
    "base-108-iceking": "Ice King",
    "base-109-wardenmech": "Warden Mech",
    "base-110-starlight": "Starlight",
    "base-111-krakenqueen": "Kraken Queen",
    "base-112-eclipse": "Eclipse",
    "base-113-titanmech": "Titan Mech",
    "base-114-phoenixmech": "Phoenix Mech",
    "base-115-leviathan": "Leviathan",
    "base-116-moonqueen": "Moon Queen",
    "base-117-destroyermech": "Destroyer Mech",
    "base-118-comet": "Comet",
    "base-119-fenrir": "Fenrir",
    "base-120-starqueen": "Star Queen",
    "base-121-huntermech": "Hunter Mech",
    "base-122-aurora": "Aurora",
    "base-123-jormungandr": "Jormungandr",
    "base-124-nightqueen": "Night Queen",
    "base-125-sentinelwolfmech": "Sentinel Wolf Mech",
    "base-126-galaxy": "Galaxy",
    "base-127-manticore": "Manticore",
    "base-128-voidqueen": "Void Queen",
    "base-129-paladinmech": "Paladin Mech",
    "base-130-nebulaqueen": "Nebula Queen",
    "base-131-gorgon": "Gorgon",
    "base-132-eclipsequeen": "Eclipse Queen",
    "base-133-roninmech": "Ronin Mech",
    "base-134-supernova": "Supernova",
    "base-135-sphinxqueen": "Sphinx Queen",
    "base-136-blackhole": "Black Hole",
    "base-137-guardianmech": "Guardian Mech",
    "base-138-cosmos": "Cosmos",
    "base-139-chimeraqueen": "Chimera Queen",
    "base-140-darkstar": "Dark Star",
    "base-141-knightmech": "Knight Mech",
    "base-142-quasar": "Quasar",
    "base-143-dragonqueen": "Dragon Queen",
    "base-144-pulsar": "Pulsar",
    "base-145-berserkermech": "Berserker Mech",
    "base-146-celestialqueen": "Celestial Queen",
    "base-147-krakenking": "Kraken King",
    "base-148-magnetar": "Magnetar",
    "base-149-vanguardwolf": "Vanguard Wolf",
    "base-150-aether": "Aether",
    "base-151-phoenixqueenmech": "Phoenix Queen Mech",
    "base-152-voidstar": "Void Star",
    "base-153-titanqueen": "Titan Queen",
    "base-154-starlightmech": "Starlight Mech",
    "base-155-griffinqueen": "Griffin Queen",
    "base-156-eventhorizon": "Event Horizon",
    "base-157-warlordmech": "Warlord Mech",
    "base-158-nebulaking": "Nebula King",
    "base-159-pegasusqueen": "Pegasus Queen",
    "base-160-singularity": "Singularity",
    "base-161-gladiatormech": "Gladiator Mech",
    "base-162-starking": "Star King",
    "base-163-unicornqueen": "Unicorn Queen",
    "base-164-wormhole": "Wormhole",
    "base-165-centurionmech": "Centurion Mech",
    "base-166-moonking": "Moon King",
    "base-167-dragonkingmech": "Dragon King Mech",
    "base-168-quantum": "Quantum",
    "base-169-spartanmech": "Spartan Mech",
    "base-170-galaxyking": "Galaxy King",
    "base-171-sphinxking": "Sphinx King",
    "base-172-darkmatter": "Dark Matter",
    "base-173-roninkingmech": "Ronin King Mech",
    "base-174-cometking": "Comet King",
    "base-175-chimeraking": "Chimera King",
    "base-176-neutron": "Neutron",
    "base-177-samuraimech": "Samurai Mech",
    "base-178-supernovaking": "Supernova King",
    "base-179-basiliskking": "Basilisk King",
    "base-180-pulsarking": "Pulsar King",
    "base-181-knightkingmech": "Knight King Mech",
    "base-182-eclipseking": "Eclipse King",
    "base-183-wyvernking": "Wyvern King",
    "base-184-quasarking": "Quasar King",
    "base-185-paladinkingmech": "Paladin King Mech",
    "base-186-shadowking": "Shadow King",
    "base-187-cerberusking": "Cerberus King",
    "base-188-magnetarking": "Magnetar King",
    "base-189-warmachineking": "War Machine King",
    "base-190-cosmicking": "Cosmic King",
    "base-191-hydraking": "Hydra King",
    "base-192-darkstarking": "Dark Star King",
    "base-193-guardiankingmech": "Guardian King Mech",
    "base-194-nebulaqueen": "Nebula Queen",
    "base-195-manticoreking": "Manticore King",
    "base-196-voidqueen": "Void Queen",
    "base-197-titankingmech": "Titan King Mech",
    "base-198-starqueen": "Star Queen",
    "base-199-gorgonking": "Gorgon King",
    "base-200-eventhorizonqueen": "Event Horizon Queen",
    "base-201-wardenkingmech": "Warden King Mech",
    "base-202-auroraqueen": "Aurora Queen",
    "base-203-sphinxqueen": "Sphinx Queen",
    "base-204-singularityqueen": "Singularity Queen",
    "base-205-sentinelkingmech": "Sentinel King Mech",
    "base-206-galaxyqueen": "Galaxy Queen",
    "base-207-chimeraqueen": "Chimera Queen",
    "base-208-wormholequeen": "Wormhole Queen",
    "base-209-wardenqueenmech": "Warden Queen Mech",
    "base-210-cosmicqueen": "Cosmic Queen",
    "base-211-basiliskqueen": "Basilisk Queen",
    "base-212-quantumqueen": "Quantum Queen",
    "base-213-knightqueenmech": "Knight Queen Mech",
    "base-214-eclipsequeen": "Eclipse Queen",
    "base-215-wyvernqueen": "Wyvern Queen",
    "base-216-neutronqueen": "Neutron Queen",
    "base-217-paladinqueenmech": "Paladin Queen Mech",
    "base-218-shadowqueen": "Shadow Queen",
    "base-219-cerberusqueen": "Cerberus Queen",
    "base-220-darkmatterqueen": "Dark Matter Queen",
    "base-221-guardianqueenmech": "Guardian Queen Mech",
    "base-222-supernovaqueen": "Supernova Queen",
    "base-223-hydraqueen": "Hydra Queen",
    "base-224-eventhorizonking": "Event Horizon King",
    "base-225-titanqueenmech": "Titan Queen Mech",
    "base-226-moonqueen": "Moon Queen",
    "base-227-manticorequeen": "Manticore Queen",
    "base-228-singularityking": "Singularity King",
    "base-229-warlordqueenmech": "Warlord Queen Mech",
    "base-230-starking": "Star King",
    "base-231-gorgonqueen": "Gorgon Queen",
    "base-232-wormholeking": "Wormhole King",
    "base-233-knightkingmech": "Knight King Mech",
    "base-234-galaxyking": "Galaxy King",
    "base-235-chimeraking": "Chimera King",
    "base-236-darkstarking": "Dark Star King",
    "base-237-sentinelqueenmech": "Sentinel Queen Mech",
    "base-238-nebulaking": "Nebula King",
    "base-239-basiliskking": "Basilisk King",
    "base-240-pulsarking": "Pulsar King",
    "base-241-guardiankingmech": "Guardian King Mech",
    "base-242-quasarking": "Quasar King",
    "base-243-wyvernking": "Wyvern King",
    "base-244-magnetarking": "Magnetar King",
    "base-245-vanguardqueenmech": "Vanguard Queen Mech",
    "base-246-aetherking": "Aether King",
    "base-247-cerberusking": "Cerberus King",
    "base-248-cometqueen": "Comet Queen",
    "base-249-titankingmech": "Titan King Mech",
    "base-250-auroraking": "Aurora King",
    "base-251-phoenixking": "Phoenix King",
    "base-252-griffinking": "Griffin King",
    "base-253-pegasusking": "Pegasus King",
    "base-254-unicornking": "Unicorn King",
    "base-255-dragonqueenmech": "Dragon Queen Mech",
    "base-256-sphinxkingmech": "Sphinx King Mech",
    "base-257-chimeraqueenmech": "Chimera Queen Mech",
    "base-258-basiliskqueenmech": "Basilisk Queen Mech",
    "base-259-wyvernqueenmech": "Wyvern Queen Mech",
    "base-260-cerberusqueenmech": "Cerberus Queen Mech",
    "base-261-hydrakingmech": "Hydra King Mech",
    "base-262-manticorekingmech": "Manticore King Mech",
    "base-263-gorgonkingmech": "Gorgon King Mech",
    "base-264-griffinqueenmech": "Griffin Queen Mech",
    "base-265-pegasusqueenmech": "Pegasus Queen Mech",
    "base-266-unicornqueenmech": "Unicorn Queen Mech",
    "base-267-sphinxqueenmech": "Sphinx Queen Mech",
    "base-268-chimerakingmech": "Chimera King Mech",
    "base-269-basiliskkingmech": "Basilisk King Mech",
    "base-270-wyvernkingmech": "Wyvern King Mech",
    "base-271-cerberuskingmech": "Cerberus King Mech",
    "base-272-hydraqueenmech": "Hydra Queen Mech",
    "base-273-manticorequeenmech": "Manticore Queen Mech",
    "base-274-gorgonqueenmech": "Gorgon Queen Mech",
    "base-275-phoenixkingmech": "Phoenix King Mech",
    "base-276-griffinkingmech": "Griffin King Mech",
    "base-277-pegasuskingmech": "Pegasus King Mech",
    "base-278-unicornkingmech": "Unicorn King Mech",
    "base-279-krakenqueenmech": "Kraken Queen Mech",
    "base-280-leviathankingmech": "Leviathan King Mech",
    "base-281-fenrirqueenmech": "Fenrir Queen Mech",
    "base-282-jormungandrkingmech": "Jormungandr King Mech",
    "base-283-krakenkingmech": "Kraken King Mech",
    "base-284-leviathanqueenmech": "Leviathan Queen Mech",
    "base-285-fenrirkingmech": "Fenrir King Mech",
    "base-286-jormungandrqueenmech": "Jormungandr Queen Mech",
    "base-287-minotaurkingmech": "Minotaur King Mech",
    "base-288-centaurkingmech": "Centaur King Mech",
    "base-289-harpyqueenmech": "Harpy Queen Mech",
    "base-290-basiliskmech": "Basilisk Mech",
    "base-291-minotaurqueenmech": "Minotaur Queen Mech",
    "base-292-centaurqueenmech": "Centaur Queen Mech",
    "base-293-harpykingmech": "Harpy King Mech",
    "base-294-wyvernmech": "Wyvern Mech",
    "base-295-cerberusmech": "Cerberus Mech",
    "base-296-hydramech": "Hydra Mech",
    "base-297-manticoremech": "Manticore Mech",
    "base-298-gorgonmech": "Gorgon Mech",
    "base-299-sphinxmech": "Sphinx Mech",
    "base-300-chimeramech": "Chimera Mech",
    "base-301-krakenmech": "Kraken Mech",
    "base-302-leviathanmech": "Leviathan Mech",
    "base-303-fenrirmech": "Fenrir Mech",
    "base-304-jormungandrmech": "Jormungandr Mech",
    "base-305-minotaurmech": "Minotaur Mech",
    "base-306-centaurmech": "Centaur Mech",
    "base-307-harpymech": "Harpy Mech",
    "base-308-dragonmech": "Dragon Mech",
    "base-309-griffinmech": "Griffin Mech",
    "base-310-pegasusmech": "Pegasus Mech",
    "base-311-unicornmech": "Unicorn Mech",
    "base-312-leviathanqueen": "Leviathan Queen",
    "base-313-fenrirqueen": "Fenrir Queen",
    "base-314-jormungandrqueen": "Jormungandr Queen",
    "base-315-minotaurqueen": "Minotaur Queen",
    "base-316-centaurqueen": "Centaur Queen",
    "base-317-harpyqueen": "Harpy Queen",
    "base-318-leviathanking": "Leviathan King",
    "base-319-fenrirking": "Fenrir King",
    "base-320-jormungandrking": "Jormungandr King",
    "base-321-minotaurking": "Minotaur King",
    "base-322-centaurking": "Centaur King",
    "base-323-harpyking": "Harpy King",
    "base-324-dragonking": "Dragon King",
    "base-325-stormdragonmech": "Storm Dragon Mech",
    "base-326-voiddragonmech": "Void Dragon Mech",
    "base-327-stormdragonqueen": "Storm Dragon Queen",
    "base-328-voiddragonqueen": "Void Dragon Queen",
    "base-329-stormdragonking": "Storm Dragon King",
    "base-330-voiddragonking": "Void Dragon King",
    "base-331-stormgriffinmech": "Storm Griffin Mech",
    "base-332-voidgriffinmech": "Void Griffin Mech",
    "base-333-stormpegasusmech": "Storm Pegasus Mech",
    "base-334-voidpegasusmech": "Void Pegasus Mech",
    "base-335-stormunicornmech": "Storm Unicorn Mech",
    "base-336-voidunicornmech": "Void Unicorn Mech",
    "base-337-stormharpymech": "Storm Harpy Mech",
    "base-338-voidharpymech": "Void Harpy Mech",
    "base-339-stormsphinxmech": "Storm Sphinx Mech",
    "base-340-voidsphinxmech": "Void Sphinx Mech",
    "base-341-stormchimeramech": "Storm Chimera Mech",
    "base-342-voidchimeramech": "Void Chimera Mech",
    "base-343-stormbasiliskmech": "Storm Basilisk Mech",
    "base-344-voidbasiliskmech": "Void Basilisk Mech",
    "base-345-stormwyvernmech": "Storm Wyvern Mech",
    "base-346-voidwyvernmech": "Void Wyvern Mech",
    "base-347-stormcerberusmech": "Storm Cerberus Mech",
    "base-348-voidcerberusmech": "Void Cerberus Mech",
    "base-349-stormhydramech": "Storm Hydra Mech",
    "base-350-voidhydramech": "Void Hydra Mech",
    "base-351-stormmanticoremech": "Storm Manticore Mech",
    "base-352-voidmanticoremech": "Void Manticore Mech",
    "base-353-stormgorgonmech": "Storm Gorgon Mech",
    "base-354-voidgorgonmech": "Void Gorgon Mech",
    "base-355-stormkrakenmech": "Storm Kraken Mech",
    "base-356-voidkrakenmech": "Void Kraken Mech",
    "base-357-stormleviathanmech": "Storm Leviathan Mech",
    "base-358-voidleviathanmech": "Void Leviathan Mech",
    "base-359-stormfenrirmech": "Storm Fenrir Mech",
    "base-360-voidfenrirmech": "Void Fenrir Mech",
    "base-361-stormjormungandrmech": "Storm Jormungandr Mech",
    "base-362-voidjormungandrmech": "Void Jormungandr Mech",
    "base-363-stormminotaurmech": "Storm Minotaur Mech",
    "base-364-voidminotaurmech": "Void Minotaur Mech",
    "base-365-stormcentaurmech": "Storm Centaur Mech",
    "base-366-voidcentaurmech": "Void Centaur Mech",
    "base-367-stormharpyqueen": "Storm Harpy Queen",
    "base-368-voidharpyqueen": "Void Harpy Queen",
    "base-369-stormharpyking": "Storm Harpy King",
    "base-370-voidharpyking": "Void Harpy King",
    "base-371-stormdragonqueenmech": "Storm Dragon Queen Mech",
    "base-372-voiddragonqueenmech": "Void Dragon Queen Mech",
    "base-373-stormdragonkingmech": "Storm Dragon King Mech",
    "base-374-voiddragonkingmech": "Void Dragon King Mech",
    "base-375-stormgriffinqueenmech": "Storm Griffin Queen Mech",
    "base-376-voidgriffinqueenmech": "Void Griffin Queen Mech",
    "base-377-stormgriffinkingmech": "Storm Griffin King Mech",
    "base-378-voidgriffinkingmech": "Void Griffin King Mech",
    "base-379-stormpegasusqueenmech": "Storm Pegasus Queen Mech",
    "base-380-voidpegasusqueenmech": "Void Pegasus Queen Mech",
    "base-381-stormpegasuskingmech": "Storm Pegasus King Mech",
    "base-382-voidpegasuskingmech": "Void Pegasus King Mech",
    "base-383-stormunicornqueenmech": "Storm Unicorn Queen Mech",
    "base-384-voidunicornqueenmech": "Void Unicorn Queen Mech",
    "base-385-stormunicornkingmech": "Storm Unicorn King Mech",
    "base-386-voidunicornkingmech": "Void Unicorn King Mech",
    "base-387-stormharpyqueenmech": "Storm Harpy Queen Mech",
    "base-388-voidharpyqueenmech": "Void Harpy Queen Mech",
    "base-389-stormharpykingmech": "Storm Harpy King Mech",
    "base-390-voidharpykingmech": "Void Harpy King Mech",
    "base-391-stormsphinxqueenmech": "Storm Sphinx Queen Mech",
    "base-392-voidsphinxqueenmech": "Void Sphinx Queen Mech",
    "base-393-stormsphinxkingmech": "Storm Sphinx King Mech",
    "base-394-voidsphinxkingmech": "Void Sphinx King Mech",
    "base-395-stormchimeraqueenmech": "Storm Chimera Queen Mech",
    "base-396-voidchimeraqueenmech": "Void Chimera Queen Mech",
    "base-397-stormchimerakingmech": "Storm Chimera King Mech",
    "base-398-voidchimerakingmech": "Void Chimera King Mech",
    "base-399-stormbasiliskqueenmech": "Storm Basilisk Queen Mech",
    "base-400-voidbasiliskqueenmech": "Void Basilisk Queen Mech",
    "base-401-stormbasiliskkingmech": "Storm Basilisk King Mech",
    "base-402-voidbasiliskkingmech": "Void Basilisk King Mech",
    "base-403-stormwyvernqueenmech": "Storm Wyvern Queen Mech",
    "base-404-voidwyvernqueenmech": "Void Wyvern Queen Mech",
    "base-405-stormwyvernkingmech": "Storm Wyvern King Mech",
    "base-406-voidwyvernkingmech": "Void Wyvern King Mech",
    "base-407-stormcerberusqueenmech": "Storm Cerberus Queen Mech",
    "base-408-voidcerberusqueenmech": "Void Cerberus Queen Mech",
    "base-409-stormcerberuskingmech": "Storm Cerberus King Mech",
    "base-410-voidcerberuskingmech": "Void Cerberus King Mech",
    "base-411-stormhydraqueenmech": "Storm Hydra Queen Mech",
    "base-412-voidhydraqueenmech": "Void Hydra Queen Mech",
    "base-413-stormhydrakingmech": "Storm Hydra King Mech",
    "base-414-voidhydrakingmech": "Void Hydra King Mech",
    "base-415-stormfenrirqueenmech": "Storm Fenrir Queen Mech",
    "base-416-voidfenrirqueenmech": "Void Fenrir Queen Mech",
    "base-417-stormfenrirkingmech": "Storm Fenrir King Mech",
    "base-418-voidfenrirkingmech": "Void Fenrir King Mech",
    "base-419-stormjormungandrqueenmech": "Storm Jormungandr Queen Mech",
    "base-420-voidjormungandrqueenmech": "Void Jormungandr Queen Mech",
    "base-421-stormjormungandrkingmech": "Storm Jormungandr King Mech",
    "base-422-voidjormungandrkingmech": "Void Jormungandr King Mech",
    "base-423-stormminotaurqueenmech": "Storm Minotaur Queen Mech",
    "base-424-voidminotaurqueenmech": "Void Minotaur Queen Mech",
    "base-425-stormminotaurkingmech": "Storm Minotaur King Mech",
    "base-426-voidminotaurkingmech": "Void Minotaur King Mech",
    "base-427-stormcentaurqueenmech": "Storm Centaur Queen Mech",
    "base-428-voidcentaurqueenmech": "Void Centaur Queen Mech",
    "base-429-stormcentaurkingmech": "Storm Centaur King Mech",
    "base-430-voidcentaurkingmech": "Void Centaur King Mech",
    "base-431-stormkrakenqueenmech": "Storm Kraken Queen Mech",
    "base-432-voidkrakenqueenmech": "Void Kraken Queen Mech",
    "base-433-stormkrakenkingmech": "Storm Kraken King Mech",
    "base-434-voidkrakenkingmech": "Void Kraken King Mech",
    "base-435-stormleviathanqueenmech": "Storm Leviathan Queen Mech",
    "base-436-voidleviathanqueenmech": "Void Leviathan Queen Mech",
    "base-437-stormleviathankingmech": "Storm Leviathan King Mech",
    "base-438-voidleviathankingmech": "Void Leviathan King Mech",
    "base-439-stormmanticorequeenmech": "Storm Manticore Queen Mech",
    "base-440-voidmanticorequeenmech": "Void Manticore Queen Mech",
    "base-441-stormmanticorekingmech": "Storm Manticore King Mech",
    "base-442-voidmanticorekingmech": "Void Manticore King Mech",
    "base-443-stormgorgonqueenmech": "Storm Gorgon Queen Mech",
    "base-444-voidgorgonqueenmech": "Void Gorgon Queen Mech",
    "base-445-stormgorgonkingmech": "Storm Gorgon King Mech",
    "base-446-voidgorgonkingmech": "Void Gorgon King Mech",
    "base-447-stormphoenixqueenmech": "Storm Phoenix Queen Mech",
    "base-448-voidphoenixqueenmech": "Void Phoenix Queen Mech",
    "base-449-stormphoenixkingmech": "Storm Phoenix King Mech",
    "base-450-voidphoenixkingmech": "Void Phoenix King Mech",
    "base-451-stormtitanqueenmech": "Storm Titan Queen Mech",
    "base-452-voidtitanqueenmech": "Void Titan Queen Mech",
    "base-453-stormtitankingmech": "Storm Titan King Mech",
    "base-454-voidtitankingmech": "Void Titan King Mech",
    "base-455-stormwraithqueenmech": "Storm Wraith Queen Mech",
    "base-456-voidwraithqueenmech": "Void Wraith Queen Mech",
    "base-457-stormwraithkingmech": "Storm Wraith King Mech",
    "base-458-voidwraithkingmech": "Void Wraith King Mech",
    "base-459-stormvalkyriequeenmech": "Storm Valkyrie Queen Mech",
    "base-460-voidvalkyriequeenmech": "Void Valkyrie Queen Mech",
    "base-461-stormvalkyriekingmech": "Storm Valkyrie King Mech",
    "base-462-voidvalkyriekingmech": "Void Valkyrie King Mech",
    "base-463-stormgolemqueenmech": "Storm Golem Queen Mech",
    "base-464-voidgolemqueenmech": "Void Golem Queen Mech",
    "base-465-stormgolemkingmech": "Storm Golem King Mech",
    "base-466-voidgolemkingmech": "Void Golem King Mech",
    "base-467-stormdjinnqueenmech": "Storm Djinn Queen Mech",
    "base-468-voiddjinnqueenmech": "Void Djinn Queen Mech",
    "base-469-stormdjinnkingmech": "Storm Djinn King Mech",
    "base-470-voiddjinnkingmech": "Void Djinn King Mech",
    "base-471-stormkitsunequeenmech": "Storm Kitsune Queen Mech",
    "base-472-voidkitsunequeenmech": "Void Kitsune Queen Mech",
    "base-473-stormkitsunekingmech": "Storm Kitsune King Mech",
    "base-474-voidkitsunekingmech": "Void Kitsune King Mech",
    "base-475-stormnagaqueenmech": "Storm Naga Queen Mech",
    "base-476-voidnagaqueenmech": "Void Naga Queen Mech",
    "base-477-stormnagakingmech": "Storm Naga King Mech",
    "base-478-voidnagakingmech": "Void Naga King Mech",
    "base-479-stormoniqueenmech": "Storm Oni Queen Mech",
    "base-480-voidoniqueenmech": "Void Oni Queen Mech",
    "base-481-stormonikingmech": "Storm Oni King Mech",
    "base-482-voidonikingmech": "Void Oni King Mech",
    "base-483-stormbansheequeenmech": "Storm Banshee Queen Mech",
    "base-484-voidbansheequeenmech": "Void Banshee Queen Mech",
    "base-485-stormbansheekingmech": "Storm Banshee King Mech",
    "base-486-voidbansheekingmech": "Void Banshee King Mech",
    "base-487-stormcyclopsqueenmech": "Storm Cyclops Queen Mech",
    "base-488-voidcyclopsqueenmech": "Void Cyclops Queen Mech",
    "base-489-stormcyclopskingmech": "Storm Cyclops King Mech",
    "base-490-voidcyclopskingmech": "Void Cyclops King Mech",
    "base-491-stormlamiaqueenmech": "Storm Lamia Queen Mech",
    "base-492-voidlamiaqueenmech": "Void Lamia Queen Mech",
    "base-493-stormlamiakingmech": "Storm Lamia King Mech",
    "base-494-voidlamiakingmech": "Void Lamia King Mech",
    "base-495-stormtenguqueenmech": "Storm Tengu Queen Mech",
    "base-496-voidtenguqueenmech": "Void Tengu Queen Mech",
    "base-497-stormtengukingmech": "Storm Tengu King Mech",
    "base-498-voidtengukingmech": "Void Tengu King Mech",
    "base-499-stormyetiqueenmech": "Storm Yeti Queen Mech",
    "base-500-voidyetiqueenmech": "Void Yeti Queen Mech",
    "base-501-stormyetikingmech": "Storm Yeti King Mech",
    "base-502-voidyetikingmech": "Void Yeti King Mech",
    "base-503-stormwendigoqueenmech": "Storm Wendigo Queen Mech",
    "base-504-voidwendigoqueenmech": "Void Wendigo Queen Mech",
    "base-505-stormwendigokingmech": "Storm Wendigo King Mech",
    "base-506-voidwendigokingmech": "Void Wendigo King Mech",
    "base-507-stormkelpiequeenmech": "Storm Kelpie Queen Mech",
    "base-508-voidkelpiequeenmech": "Void Kelpie Queen Mech",
    "base-509-stormkelpiekingmech": "Storm Kelpie King Mech",
    "base-510-voidkelpiekingmech": "Void Kelpie King Mech",
    "base-511-stormsatyrqueenmech": "Storm Satyr Queen Mech",
    "base-512-voidsatyrqueenmech": "Void Satyr Queen Mech",
    "base-513-stormsatyrkingmech": "Storm Satyr King Mech",
    "base-514-voidsatyrkingmech": "Void Satyr King Mech",
}

TIERS = [("Common", 4000), ("Rare", 2000), ("Epic", 1000),
         ("Legendary", 600), ("Mythic", 150), ("Genesis", 27)]

SEED = 7777


def genesis_picks():
    """One Genesis per base for the first 26 bases plus the Genesis Prime:
    base 01 with Prismatic energy and a Gold aura. 27 total, fixed, even as
    more bases are added."""
    picks = []
    for base in sorted(BASE_NAMES)[:26]:
        picks.append((base, {"Energy": "Gold", "Emblem": "Genesis Mark",
                             "Frame": "Corner", "Effects": "Halo Ring",
                             "Aura": "Violet"}))
    picks.append(("base-01-crown", {"Energy": "Prismatic",
                                    "Emblem": "Genesis Mark",
                                    "Frame": "Corner", "Effects": "Halo Ring",
                                    "Aura": "Gold"}))
    return picks


def build_assignment(seed=SEED):
    rng = random.Random(seed)
    genesis = genesis_picks()
    used = {(b, tuple(t.values())) for b, t in genesis}
    pools = {tier: [] for tier, _ in TIERS[:-1]}
    for base in sorted(BASE_NAMES):
        for energy in ENERGIES:
            for emblem in EMBLEMS:
                for frame in FRAMES:
                    for effect in EFFECTS:
                        for aura in AURAS:
                            traits = {"Energy": energy, "Emblem": emblem,
                                      "Frame": frame, "Effects": effect,
                                      "Aura": aura}
                            key = (base, tuple(traits.values()))
                            if key in used:
                                continue
                            pools[rarity_for(traits)].append((base, traits))
    assignment = [(b, t, "Genesis") for b, t in genesis]
    for tier, count in TIERS[:-1]:
        pool = pools[tier]
        if len(pool) < count:
            raise SystemExit(f"{tier}: pool {len(pool)} < needed {count}")
        for base, traits in rng.sample(pool, count):
            assignment.append((base, traits, tier))
    rng.shuffle(assignment)
    return assignment, {t: len(p) for t, p in pools.items()}


def aura_proof():
    """Render base 01 with Aura None / Violet / Gold to check the new
    dimension by eye before the full run."""
    base_path = os.path.join(BASES_DIR, "base-01-crown.webp")
    out_dir = os.path.join(HERE, "variants", "aura-proof")
    os.makedirs(out_dir, exist_ok=True)
    base_traits = {"Energy": "Violet", "Emblem": "Shield Crest",
                   "Frame": "Fine", "Effects": "None"}
    for i, aura in enumerate(["None", "Violet", "Gold"], start=1):
        traits = dict(base_traits, Aura=aura)
        render_variant(base_path, traits,
                       os.path.join(out_dir, f"aura-{i}-{aura.lower()}.png"),
                       seed=2000 + i)
        print(f"aura-{i}: {aura}")
    cell = 500
    sheet = Image.new("RGB", (3 * cell + 40, cell + 70), (5, 5, 7))
    d = ImageDraw.Draw(sheet)
    d.text((20, 20), "AETHRION - AURA PROOF: base 01, Aura None / Violet / Gold",
           fill=(232, 236, 241))
    for i, aura in enumerate(["None", "Violet", "Gold"]):
        im = Image.open(os.path.join(out_dir, f"aura-{i + 1}-{aura.lower()}.png"))
        sheet.paste(im.resize((cell, cell)), (20 + i * (cell + 10), 50))
        d.text((26 + i * (cell + 10), cell + 62), f"Aura {aura}",
               fill=(232, 236, 241))
    sheet_path = os.path.join(HERE, "..", "..", "files", "aura-proof.png")
    sheet.save(sheet_path)
    print("sheet:", sheet_path)


def run_full():
    assignment, pools = build_assignment()
    print("pools:", pools)
    print("assignment:", len(assignment))
    os.makedirs(IMAGES_DIR, exist_ok=True)
    os.makedirs(METADATA_DIR, exist_ok=True)
    t0 = time.time()
    manifest = []
    for token_id, (base, traits, tier) in enumerate(assignment, start=1):
        base_path = os.path.join(BASES_DIR, base + ".webp")
        out = os.path.join(IMAGES_DIR, f"{token_id}.jpg")
        render_variant(base_path, traits, out, seed=1000 + token_id)
        meta = variant_metadata(token_id, BASE_NAMES[base], traits, ext="jpg")
        meta["attributes"][-1]["value"] = tier
        with open(os.path.join(METADATA_DIR, f"{token_id}.json"), "w") as f:
            json.dump(meta, f, indent=2)
        manifest.append({"token_id": token_id, "base": base,
                         "traits": traits, "rarity": tier})
        if token_id % 500 == 0:
            print(f"{token_id}/7777 in {time.time() - t0:.0f}s", flush=True)
    with open(os.path.join(OUT_DIR, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2)
    print(f"DONE {len(manifest)} tokens in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--aura-proof", action="store_true")
    args = ap.parse_args()
    if args.aura_proof:
        aura_proof()
    elif args.dry_run:
        assignment, pools = build_assignment()
        print("trait pools (after Genesis picks removed):", pools)
        for tier, count in TIERS:
            have = 27 if tier == "Genesis" else pools[tier]
            print(f"{tier}: need {count}, pool {have}, ok={have >= count}")
        print("assignment total:", len(assignment))
        from collections import Counter
        print("tier counts:", Counter(t for _, _, t in assignment))
        print("base counts:", Counter(b for b, _, _ in assignment).most_common(3),
              "... min:", min(Counter(b for b, _, _ in assignment).values()),
              "max:", max(Counter(b for b, _, _ in assignment).values()))
    else:
        run_full()
