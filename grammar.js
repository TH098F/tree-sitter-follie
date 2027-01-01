/**
 * @file Follie treesitter parser
 * @author TH098 <x>
 * @license x
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
    name: "follie",

    conflicts: $ => [
        [ $.typeAlias, $.globalVar ],
        [ $.expr_comp ],
        [ $.type, $.nameExpr ],
        [ $.nameExpr, $.productCtorExpr ],
        [ $.nameExpr, $.coproductCtorExpr ],
    ],

    extras: $ => [
        /\s/,
        $.comment
    ],

    rules: {
        program: $ => repeat($.stmt),

        stmt: $ => choice(
            $.funcDecl,
            $.typeDecl,
            $.globalVar,
            $.typeAlias
        ),

        ident: $ => /[a-zA-Z_][0-9a-zA-Z_]*/,
        string_literal: $ => /\"(?:[^\"\\\\]|\\\\.)*\"/,
        number_literal: $ => /[0-9][0-9a-zA-Z_]*(\\.[0-9][0-9a-zA-Z_]*)?/,
        
        comment: $ => token(
            choice(seq("//", /.*/), seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),
        ),

        funcDecl: $ => seq($.ident, optional(seq('<', $.paramList, '>')), '(', optional($.paramList), ')', optional(seq(':', $.type)), choice(
            seq('{', $.expr, '}'),
            seq('[', optional(seq($.ident, $.type, '=')), $.expr, ']'),
            seq('{', repeat1(seq($.ident, '=', $.expr, ';')), '}'),
            ';'
        )),

        typeDecl: $ => seq($.ident, optional(seq('<', $.paramList, '>')), choice($.productTypeDecl, $.coproductTypeDecl)),

        productTypeDecl: $ => seq('{', repeat1(seq(optional($.type), $.ident, ';')), '}'),

        coproductTypeDecl: $ => seq('[', repeat(choice($.constCoproductMember, $.variantCoproductMember)), ']'),

        constCoproductMember: $ => seq('const', $.type, $.ident, '=', $.expr, ';'),
        variantCoproductMember: $ => seq($.type, optional($.ident), ';'),

        globalVar: $ => seq(optional($.type), $.ident, '=', $.expr, ';'),

        typeAlias: $ => seq($.ident, optional(seq('<', $.paramList, '>')), '=', choice($.expr, $.type), ';'),

        param: $ => seq($.type, optional($.ident)),

        paramList: $ => seq($.param, repeat(seq(',', $.param))),

        type: $ => prec.dynamic(1, seq($.ident, optional(seq('<', $.paramList, '>')), optional(seq('where', $.expr)))),

        expr: $ => $.expr_or,
        expr_if: $ => seq('if', $.expr, '{', $.expr, '}', repeat(seq('else', 'if', $.expr, '{', $.expr, '}')), 'else', '{', $.expr, '}'),
        expr_match: $ => seq('match', $.expr, '{', repeat1(seq($.expr, '=>', $.expr, ';')), '}'),
        expr_let: $ => seq('let', repeat1($.stmt), 'in', '{', $.expr, '}'),
        expr_or: $ => seq($.expr_and, repeat(seq('||', $.expr_and))),
        expr_and: $ => seq($.expr_eq, repeat(seq('&&', $.expr_eq))),
        expr_eq: $ => seq($.expr_comp, repeat(seq(choice('==', '!='), $.expr_comp))),
        expr_comp: $ => seq($.expr_add, repeat(seq(choice('<', '>', '>=', '<='), $.expr_add))),
        expr_add: $ => seq($.expr_mul, repeat(seq(choice('+', '-'), $.expr_mul))),
        expr_mul: $ => seq($.expr_primary, repeat(seq(choice('*', '/', '%'), $.expr_primary))),
        expr_primary: $ => seq(repeat(choice('-','!')),
            choice(
                seq('(', $.expr, ')'),
                $.string_literal,
                $.number_literal,
                $.nameExpr,
                $.productCtorExpr,
                $.coproductCtorExpr,
                $.funcCall,
                $.expr_if, $.expr_match, $.expr_let
            ),
            repeat(choice(
                seq('(', optional(seq($.expr, repeat(seq(',', $.expr)))), ')'),
                seq('.', $.ident)
            ))
        ),
        turbofish: $ => seq('::<', optional(seq($.expr, repeat(seq(',', $.expr)))), '>'),

        nameExpr: $ => seq($.ident, optional($.turbofish)),
        productCtorExpr: $ => seq($.ident, optional($.turbofish), '{', repeat1(seq($.ident, '=', $.expr)), '}'),
        coproductCtorExpr: $ => seq($.ident, optional($.turbofish), '[', optional(seq($.ident, '=')), $.expr, ']'),
        funcCall: $ => prec(1, seq($.ident, optional($.turbofish), '(', optional(seq($.expr, repeat(seq(',', $.expr)))), ')')),

    }
});
