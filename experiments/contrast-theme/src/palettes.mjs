// The two published themes, read from their npm packages and mapped to shared roles.
//
// Each mapping follows the theme's own documentation, not a guess from the colour names:
//   Catppuccin: the "Code Editors > Language Defaults" and "General Usage" tables in the
//     style guide, github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md
//     (read 2026-12-05 at commit d09787d).
//   Ayu: the doc comments on `Scheme.syntax` and `Scheme.editor` in the package's own
//     dist/scheme.d.ts (ayu@9.1.0).
import { flavors } from '@catppuccin/palette';
import { dark } from 'ayu';

// The roles every theme gets measured on. `text` is plain identifiers and body text;
// `comment` is code comments; the rest are syntax tokens.
export const ROLES = ['text', 'keyword', 'string', 'function', 'type', 'constant', 'operator', 'comment'];
export const SYNTAX_ROLES = ['keyword', 'string', 'function', 'type', 'constant', 'operator'];

const mocha = Object.fromEntries(flavors.mocha.colorEntries.map(([name, c]) => [name, c.hex]));

export const catppuccin = {
  id: 'catppuccin',
  name: 'Catppuccin Mocha',
  source: '@catppuccin/palette@1.8.0',
  bg: mocha.base, //                      "Background Pane: Base"
  colors: {
    text: mocha.text, //                  "Body Copy: Text"
    keyword: mocha.mauve, //              "Keyword: Mauve"
    string: mocha.green, //               "Strings: Green"
    function: mocha.blue, //              "Methods, Functions: Blue"
    type: mocha.yellow, //                "Classes, Interfaces, … Enums, Types: Yellow"
    constant: mocha.peach, //             "Constants, Numbers: Peach"
    operator: mocha.sky, //               "Operators: Sky"
    comment: mocha.overlay2, //           "Comments: Overlay 2"
  },
  names: {
    text: 'Text', keyword: 'Mauve', string: 'Green', function: 'Blue',
    type: 'Yellow', constant: 'Peach', operator: 'Sky', comment: 'Overlay 2',
  },
};

export const ayu = {
  id: 'ayu',
  name: 'Ayu Dark',
  source: 'ayu@9.1.0',
  bg: dark.editor.bg.hex(), //            editor.bg
  colors: {
    text: dark.editor.fg.hex(), //        editor.fg
    keyword: dark.syntax.keyword.hex(), // "Language keywords (if, else, return)"
    string: dark.syntax.string.hex(), //  "String literals"
    function: dark.syntax.func.hex(), //  "Function names and calls"
    type: dark.syntax.entity.hex(), //    "Class names, types, modules"
    constant: dark.syntax.constant.hex(), // "Constants and numbers"
    operator: dark.syntax.operator.hex(), // "Operators (+, -, =, etc.)"
    comment: dark.syntax.comment.hex(), // "Code comments"
  },
  names: {
    text: 'editor.fg', keyword: 'syntax.keyword', string: 'syntax.string', function: 'syntax.func',
    type: 'syntax.entity', constant: 'syntax.constant', operator: 'syntax.operator', comment: 'syntax.comment',
  },
};
