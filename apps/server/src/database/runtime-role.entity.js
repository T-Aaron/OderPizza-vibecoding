export class RuntimeRole {
  constructor({
    oid,
    rolsuper,
    rolcreatedb,
    rolcreaterole,
    rolreplication,
    rolbypassrls,
    marker,
  }) {
    this.oid = oid;
    this.rolsuper = rolsuper;
    this.rolcreatedb = rolcreatedb;
    this.rolcreaterole = rolcreaterole;
    this.rolreplication = rolreplication;
    this.rolbypassrls = rolbypassrls;
    this.marker = marker;
  }
}
