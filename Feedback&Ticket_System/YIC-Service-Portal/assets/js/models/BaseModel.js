/* Abstract parent for all client-side models */
class BaseModel {
  constructor(data = {}) {
    if (new.target === BaseModel) throw new TypeError('BaseModel is abstract.');
    Object.assign(this, data);
  }

  static fromJSON(data) { return new this(data); }
  static fromList(list) { return list.map((d) => new this(d)); }

  toJSON() { return { ...this }; }
}
YIC.BaseModel = BaseModel;
