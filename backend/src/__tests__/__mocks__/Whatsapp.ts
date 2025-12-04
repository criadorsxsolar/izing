/**
 * Mock for Whatsapp model
 * Prevents loading of actual model which has dependencies on whatsapp-web.js
 */

export default class Whatsapp {
  id: number;
  name: string;
  status: string;
  qrcode: string;
  retries: number;
  number: string;
  session: string;
  phone: any;
  tenantId: number;
  type: string;

  constructor(data: any) {
    Object.assign(this, data);
  }

  async update(data: any): Promise<void> {
    Object.assign(this, data);
  }

  static async findByPk(id: number): Promise<Whatsapp | null> {
    return null;
  }

  static async findAll(): Promise<Whatsapp[]> {
    return [];
  }
}
