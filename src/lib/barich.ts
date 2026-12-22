/** Flag of the cats rescued from Barič: badge on cards and the /barich page. */
export const BARICH_FLAG = "barich";

/** Food collected for the Barič cats, shown as "30+ kg". */
export const BARICH_FOOD_KG = 30;

/** Cats the club takes donations and adoption requests for: everyone but the Barič cats. */
export const notBarichWhere = { NOT: { flags: { some: { flag: { key: BARICH_FLAG } } } } };
