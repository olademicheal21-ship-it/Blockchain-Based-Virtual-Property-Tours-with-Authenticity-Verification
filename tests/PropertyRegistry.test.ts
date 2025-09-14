import { describe, it, expect, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

interface Property {
  owner: string;
  tourHash: Uint8Array;
  address: string;
  description: string;
  timestamp: number;
  active: boolean;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class PropertyRegistryMock {
  state: {
    properties: Map<number, Property>;
    propertiesByHash: Map<string, { propertyId: number }>;
    propertyCounter: number;
    admin: string;
    maxProperties: number;
    registrationFee: number;
  } = {
    properties: new Map(),
    propertiesByHash: new Map(),
    propertyCounter: 0,
    admin: "ST1TEST",
    maxProperties: 10000,
    registrationFee: 500,
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  reset() {
    this.state = {
      properties: new Map(),
      propertiesByHash: new Map(),
      propertyCounter: 0,
      admin: "ST1TEST",
      maxProperties: 10000,
      registrationFee: 500,
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  getProperty(propertyId: number): Result<Property | null> {
    return { ok: true, value: this.state.properties.get(propertyId) || null };
  }

  getPropertyByHash(tourHash: Uint8Array): Result<Property | null> {
    const hashStr = Buffer.from(tourHash).toString("hex");
    const id = this.state.propertiesByHash.get(hashStr)?.propertyId;
    return id !== undefined ? this.getProperty(id) : { ok: true, value: null };
  }

  getNextPropertyId(): Result<number> {
    return { ok: true, value: this.state.propertyCounter };
  }

  isAdmin(user: string): Result<boolean> {
    return { ok: true, value: user === this.state.admin };
  }

  setAdmin(newAdmin: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: 104 };
    this.state.admin = newAdmin;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: 104 };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  setMaxProperties(newMax: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: 104 };
    if (newMax <= 0) return { ok: false, value: 103 };
    this.state.maxProperties = newMax;
    return { ok: true, value: true };
  }

  registerProperty(tourHash: Uint8Array, address: string, description: string): Result<number> {
    if (tourHash.length !== 32) return { ok: false, value: 100 };
    if (!address || address.length > 256) return { ok: false, value: 105 };
    if (!description || description.length > 500) return { ok: false, value: 106 };
    const hashStr = Buffer.from(tourHash).toString("hex");
    if (this.state.propertiesByHash.has(hashStr)) return { ok: false, value: 101 };
    if (this.state.propertyCounter >= this.state.maxProperties) return { ok: false, value: 103 };
    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.state.admin });
    const id = this.state.propertyCounter;
    this.state.properties.set(id, {
      owner: this.caller,
      tourHash,
      address,
      description,
      timestamp: this.blockHeight,
      active: true,
    });
    this.state.propertiesByHash.set(hashStr, { propertyId: id });
    this.state.propertyCounter++;
    return { ok: true, value: id };
  }

  updateProperty(propertyId: number, newDescription: string): Result<boolean> {
    const property = this.state.properties.get(propertyId);
    if (!property) return { ok: false, value: 103 };
    if (property.owner !== this.caller) return { ok: false, value: 102 };
    if (!property.active) return { ok: false, value: 108 };
    if (!newDescription || newDescription.length > 500) return { ok: false, value: 106 };
    this.state.properties.set(propertyId, { ...property, description: newDescription, timestamp: this.blockHeight });
    return { ok: true, value: true };
  }

  deactivateProperty(propertyId: number): Result<boolean> {
    const property = this.state.properties.get(propertyId);
    if (!property) return { ok: false, value: 103 };
    if (property.owner !== this.caller) return { ok: false, value: 102 };
    if (!property.active) return { ok: false, value: 107 };
    this.state.properties.set(propertyId, { ...property, active: false });
    return { ok: true, value: true };
  }
}

describe("PropertyRegistry", () => {
  let contract: PropertyRegistryMock;
  const tourHash = new Uint8Array(32).fill(1);
  const address = "123 Main St";
  const description = "Cozy apartment with 3D tour";

  beforeEach(() => {
    contract = new PropertyRegistryMock();
    contract.reset();
  });

  it("registers a property successfully", () => {
    const result = contract.registerProperty(tourHash, address, description);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const property = contract.getProperty(0).value;
    expect(property?.owner).toBe("ST1TEST");
    expect(property?.tourHash).toBe(tourHash);
    expect(property?.address).toBe(address);
    expect(property?.description).toBe(description);
    expect(property?.timestamp).toBe(0);
    expect(property?.active).toBe(true);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST1TEST" }]);
  });

  it("rejects duplicate tour hash", () => {
    contract.registerProperty(tourHash, address, description);
    const result = contract.registerProperty(tourHash, "456 Oak St", "New description");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(101);
  });

  it("rejects invalid tour hash", () => {
    const invalidHash = new Uint8Array(31).fill(1);
    const result = contract.registerProperty(invalidHash, address, description);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(100);
  });

  it("rejects invalid address", () => {
    const result = contract.registerProperty(tourHash, "", description);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(105);
  });

  it("rejects invalid description", () => {
    const result = contract.registerProperty(tourHash, address, "");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(106);
  });

  it("updates property description successfully", () => {
    contract.registerProperty(tourHash, address, description);
    const result = contract.updateProperty(0, "Updated description");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const property = contract.getProperty(0).value;
    expect(property?.description).toBe("Updated description");
    expect(property?.timestamp).toBe(0);
  });

  it("rejects update by non-owner", () => {
    contract.registerProperty(tourHash, address, description);
    contract.caller = "ST2FAKE";
    const result = contract.updateProperty(0, "Unauthorized update");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(102);
  });

  it("deactivates property successfully", () => {
    contract.registerProperty(tourHash, address, description);
    const result = contract.deactivateProperty(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const property = contract.getProperty(0).value;
    expect(property?.active).toBe(false);
  });

  it("rejects deactivation of inactive property", () => {
    contract.registerProperty(tourHash, address, description);
    contract.deactivateProperty(0);
    const result = contract.deactivateProperty(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(107);
  });

  it("sets admin successfully", () => {
    const result = contract.setAdmin("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.admin).toBe("ST2TEST");
  });

  it("rejects set admin by non-admin", () => {
    contract.caller = "ST2FAKE";
    const result = contract.setAdmin("ST3TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(104);
  });

  it("sets registration fee successfully", () => {
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.registrationFee).toBe(1000);
  });

  it("rejects set registration fee by non-admin", () => {
    contract.caller = "ST2FAKE";
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(104);
  });

  it("sets max properties successfully", () => {
    const result = contract.setMaxProperties(5000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.maxProperties).toBe(5000);
  });

  it("rejects set max properties by non-admin", () => {
    contract.caller = "ST2FAKE";
    const result = contract.setMaxProperties(5000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(104);
  });
});