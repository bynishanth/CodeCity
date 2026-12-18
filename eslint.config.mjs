import ts from "eslint-config-next/typescript";
export default [
  ...ts,
  { rules: { "@typescript-eslint/no-unused-vars": "error" } },
];
