const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  // Crear roles
  const roles = ['Admin', 'Gerente', 'Empleado', 'Auditor'];
  for (const nombre of roles) {
    await prisma.role.upsert({
      where: { nombre },
      update: {},
      create: { nombre, descripcion: `Rol de ${nombre}` }
    });
  }
  console.log('✅ Roles creados: Admin, Gerente, Empleado, Auditor');

  // Crear usuario Admin
  const adminPassword = await bcrypt.hash('Admin@2026', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@techstore.com' },
    update: {},
    create: {
      email: 'admin@techstore.com',
      password: adminPassword,
      nombre_completo: 'Administrador TechStore',
      tienda_id: 1
    }
  });

  // Asignar rol Admin
  const adminRole = await prisma.role.findUnique({ where: { nombre: 'Admin' } });
  await prisma.userRole.upsert({
    where: { user_id_rol_id: { user_id: admin.id, rol_id: adminRole.id } },
    update: {},
    create: { user_id: admin.id, rol_id: adminRole.id }
  });
  console.log('✅ Usuario Admin creado');

  // Crear usuario Gerente
  const gerentePassword = await bcrypt.hash('Gerente@2026', 10);
  const gerente = await prisma.user.upsert({
    where: { email: 'gerente@techstore.com' },
    update: {},
    create: {
      email: 'gerente@techstore.com',
      password: gerentePassword,
      nombre_completo: 'Gerente Tienda 1',
      tienda_id: 1
    }
  });

  const gerenteRole = await prisma.role.findUnique({ where: { nombre: 'Gerente' } });
  await prisma.userRole.upsert({
    where: { user_id_rol_id: { user_id: gerente.id, rol_id: gerenteRole.id } },
    update: {},
    create: { user_id: gerente.id, rol_id: gerenteRole.id }
  });
  console.log('✅ Usuario Gerente creado');

  // Crear usuario Empleado
  const empleadoPassword = await bcrypt.hash('Empleado@2026', 10);
  const empleado = await prisma.user.upsert({
    where: { email: 'empleado@techstore.com' },
    update: {},
    create: {
      email: 'empleado@techstore.com',
      password: empleadoPassword,
      nombre_completo: 'Empleado Tienda 1',
      tienda_id: 1
    }
  });

  const empleadoRole = await prisma.role.findUnique({ where: { nombre: 'Empleado' } });
  await prisma.userRole.upsert({
    where: { user_id_rol_id: { user_id: empleado.id, rol_id: empleadoRole.id } },
    update: {},
    create: { user_id: empleado.id, rol_id: empleadoRole.id }
  });
  console.log('✅ Usuario Empleado creado');

  // Crear productos de ejemplo
  await prisma.product.createMany({
    skipDuplicates: true,
    data: [
      { nombre: 'Laptop HP Pavilion', descripcion: 'Laptop 15.6" i5 16GB RAM', precio: 2499.99, stock: 15, categoria: 'Laptops', tienda_id: 1, es_premium: false, creado_por: admin.id },
      { nombre: 'MacBook Pro M3', descripcion: 'MacBook Pro 14" M3 Pro', precio: 6999.99, stock: 5, categoria: 'Laptops', tienda_id: 1, es_premium: true, creado_por: admin.id },
      { nombre: 'Mouse Logitech MX', descripcion: 'Mouse inalámbrico ergonómico', precio: 299.99, stock: 50, categoria: 'Accesorios', tienda_id: 1, es_premium: false, creado_por: admin.id },
      { nombre: 'Monitor Samsung 27"', descripcion: 'Monitor 4K UHD IPS', precio: 1899.99, stock: 8, categoria: 'Monitores', tienda_id: 1, es_premium: true, creado_por: admin.id },
      { nombre: 'Teclado Mecánico Keychron', descripcion: 'Teclado mecánico RGB', precio: 449.99, stock: 25, categoria: 'Accesorios', tienda_id: 2, es_premium: false, creado_por: admin.id },
    ]
  });
  console.log('✅ Productos de ejemplo creados');

  console.log('\n🎉 Seed completado exitosamente!\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
