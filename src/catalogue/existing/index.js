import {streetEquipment} from './street-equipment.js';
import {buildingEquipment} from './building-equipment.js';
import {play} from './play.js';
import {equipment} from './field-equipment.js';
import {waterEquipment} from './water-equipment.js';
import {plants} from './plants.js';
import {buildings} from './buildings.js';
import {architecture} from './architectural-details.js';
import {landmarks} from './landmarks.js';
import {playingAreas} from './playing-areas.js';
import {landscapes} from './yards-and-water.js';
import {transport} from './streets-and-rails.js';
import {vehicles} from './vehicles.js';

export const existing=[...streetEquipment,...buildingEquipment,...play,...equipment,...waterEquipment,...plants,
  ...buildings,...architecture,...landmarks,...playingAreas,...landscapes,...transport,...vehicles];
