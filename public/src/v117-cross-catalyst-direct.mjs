/** Each input/output witnessed in two fresh Chromium sessions in
 * https://github.com/garrison2025/Elden-Ring/actions/runs/41376397795.
 * Independent pinned-v1.17 regulation math was verified during BOTH live runs,
 * not fitted to these rows. These 17 are additional input configurations,
 * NOT additional spell names, game-client checks or nonzero-enemy proofs.
 */
export const V117_CROSS_CATALYST_DIRECT=Object.freeze([
  {
    "key": "great25",
    "spell": "Great Glintstone Shard",
    "staff": "Academy Glintstone Staff",
    "reinforcement": 25,
    "rows": [
      {
        "int": 40,
        "magic": 442
      },
      {
        "int": 60,
        "magic": 577
      },
      {
        "int": 80,
        "magic": 655
      }
    ]
  },
  {
    "key": "swift25",
    "spell": "Swift Glintstone Shard",
    "staff": "Academy Glintstone Staff",
    "reinforcement": 25,
    "rows": [
      {
        "int": 40,
        "magic": 239
      },
      {
        "int": 60,
        "magic": 312
      },
      {
        "int": 80,
        "magic": 354
      }
    ]
  },
  {
    "key": "arc20",
    "spell": "Glintstone Arc",
    "staff": "Academy Glintstone Staff",
    "reinforcement": 20,
    "rows": [
      {
        "int": 40,
        "magic": 286
      },
      {
        "int": 60,
        "magic": 369
      },
      {
        "int": 80,
        "magic": 416
      }
    ]
  },
  {
    "key": "comet20",
    "spell": "Comet",
    "staff": "Academy Glintstone Staff",
    "reinforcement": 20,
    "rows": [
      {
        "int": 60,
        "magic": 728,
        "chargedMagic": 910
      },
      {
        "int": 80,
        "magic": 820,
        "chargedMagic": 1025
      }
    ]
  },
  {
    "key": "comet25",
    "spell": "Comet",
    "staff": "Academy Glintstone Staff",
    "reinforcement": 25,
    "rows": [
      {
        "int": 60,
        "magic": 799,
        "chargedMagic": 999
      },
      {
        "int": 80,
        "magic": 907,
        "chargedMagic": 1133
      }
    ]
  }
].map(group=>Object.freeze({...group,rows:Object.freeze(group.rows.map(row=>Object.freeze(row)))})));
export const V117_CROSS_CATALYST_BROWSER_RUN=41376397795;
