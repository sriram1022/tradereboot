import Decimal from "decimal.js";

type Variable = "cartons" | "kgPerCarton";

type Operator = "+" | "-" | "*" | "/";

type Expression =
  | {
      type: "number";
      value: string;
    }
  | {
      type: "variable";
      name: Variable;
    }
  | {
      type: "binary";
      operator: Operator;
      left: Expression;
      right: Expression;
    }
  | {
      type: "unary";
      operator: "+" | "-";
      operand: Expression;
    };

interface FormulaVariables {
  cartons: number;
  kgPerCarton: number;
}

// Convert expression into individual tokens
function tokenize(formula: string): string[] {
  if (!formula.trim()) {
    throw new Error("Formula cannot be empty");
  }

  if (formula.length > 500) {
    throw new Error("Formula is too long");
  }

  const tokens: string[] = [];

  const pattern =
    /\s+|(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z_][A-Za-z0-9_]*|[+\-*/()]/y;

  let position = 0;

  while (position < formula.length) {
    pattern.lastIndex = position;

    const match = pattern.exec(formula);

    if (!match) {
      throw new Error(
        `Invalid character at position ${position + 1}`
      );
    }

    if (match[0].trim()) {
      tokens.push(match[0]);
    }

    position = pattern.lastIndex;
  }

  return tokens;
}

// Convert tokens into an expression tree
class FormulaParser {
  private position = 0;

  constructor(private tokens: string[]) {}

  private peek(): string | undefined {
    return this.tokens[this.position];
  }

  private consume(): string {
    const token = this.tokens[this.position];

    if (token === undefined) {
      throw new Error(
        "Unexpected end of formula"
      );
    }

    this.position++;

    return token;
  }

  parse(): Expression {
    const expression = this.parseExpression();

    if (this.position !== this.tokens.length) {
      throw new Error(
        `Unexpected token: ${this.peek()}`
      );
    }

    return expression;
  }

  private parseExpression(): Expression {
    let left = this.parseTerm();

    while (
      this.peek() === "+" ||
      this.peek() === "-"
    ) {
      const operator =
        this.consume() as "+" | "-";

      const right = this.parseTerm();

      left = {
        type: "binary",
        operator,
        left,
        right
      };
    }

    return left;
  }

  private parseTerm(): Expression {
    let left = this.parseFactor();

    while (
      this.peek() === "*" ||
      this.peek() === "/"
    ) {
      const operator =
        this.consume() as "*" | "/";

      const right = this.parseFactor();

      left = {
        type: "binary",
        operator,
        left,
        right
      };
    }

    return left;
  }

  private parseFactor(): Expression {
    const token = this.consume();

    if (token === "+" || token === "-") {
      return {
        type: "unary",
        operator: token,
        operand: this.parseFactor()
      };
    }

    if (token === "(") {
      const expression =
        this.parseExpression();

      if (this.consume() !== ")") {
        throw new Error(
          "Missing closing parenthesis"
        );
      }

      return expression;
    }

    if (
      /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)
    ) {
      return {
        type: "number",
        value: token
      };
    }

    if (
      token === "cartons" ||
      token === "kgPerCarton"
    ) {
      return {
        type: "variable",
        name: token
      };
    }

    throw new Error(
      `Unknown or invalid token: ${token}`
    );
  }
}

// Safely evaluate the expression tree
function evaluate(
  expression: Expression,
  variables: FormulaVariables
): Decimal {
  switch (expression.type) {
    case "number":
      return new Decimal(expression.value);

    case "variable":
      return new Decimal(
        variables[expression.name]
      );

    case "unary": {
      const value = evaluate(
        expression.operand,
        variables
      );

      return expression.operator === "-"
        ? value.negated()
        : value;
    }

    case "binary": {
      const left = evaluate(
        expression.left,
        variables
      );

      const right = evaluate(
        expression.right,
        variables
      );

      switch (expression.operator) {
        case "+":
          return left.plus(right);

        case "-":
          return left.minus(right);

        case "*":
          return left.times(right);

        case "/":
          if (right.isZero()) {
            throw new Error(
              "Division by zero is not allowed"
            );
          }

          return left.dividedBy(right);
      }
    }
  }
}

// Check whether an expression contains variables
function isConstant(
  expression: Expression
): boolean {
  switch (expression.type) {
    case "number":
      return true;

    case "variable":
      return false;

    case "unary":
      return isConstant(expression.operand);

    case "binary":
      return (
        isConstant(expression.left) &&
        isConstant(expression.right)
      );
  }
}

// Reject constant zero divisors during import
function validateExpression(
  expression: Expression
): void {
  if (expression.type === "unary") {
    validateExpression(expression.operand);
  }

  if (expression.type === "binary") {
    validateExpression(expression.left);
    validateExpression(expression.right);

    if (
      expression.operator === "/" &&
      isConstant(expression.right)
    ) {
      const divisor = evaluate(
        expression.right,
        {
          cartons: 0,
          kgPerCarton: 0
        }
      );

      if (divisor.isZero()) {
        throw new Error(
          "Formula contains division by zero"
        );
      }
    }
  }
}

// Validate formula before publishing
export function validateFormula(
  formula: string
): void {
  const tokens = tokenize(formula);

  const parser = new FormulaParser(tokens);

  const expression = parser.parse();

  validateExpression(expression);
}

// Calculate quantity during invoice preview
export function calculateFormula(
  formula: string,
  variables: FormulaVariables
): Decimal {
  if (
    !Number.isSafeInteger(variables.cartons) ||
    variables.cartons <= 0
  ) {
    throw new Error(
      "Cartons must be a positive whole number"
    );
  }

  if (
    !Number.isFinite(variables.kgPerCarton) ||
    variables.kgPerCarton <= 0
  ) {
    throw new Error(
      "Kg per carton must be a positive number"
    );
  }

  const tokens = tokenize(formula);

  const parser = new FormulaParser(tokens);

  const expression = parser.parse();

  validateExpression(expression);

  const result = evaluate(
    expression,
    variables
  );

  if (
    !result.isFinite() ||
    result.lte(0) ||
    !Number.isFinite(result.toNumber())
  ) {
    throw new Error(
      "Calculated quantity must be positive and finite"
    );
  }

  return result;
}