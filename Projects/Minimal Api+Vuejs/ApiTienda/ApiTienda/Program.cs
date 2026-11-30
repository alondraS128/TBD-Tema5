using Dapper;
using Npgsql;
using System.Data;
using ApiTienda.Models;

var builder = WebApplication.CreateBuilder(args);

// Servicio CORS
builder.Services.AddCors(options =>
    options.AddPolicy("vue", policy =>
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddScoped<IDbConnection>(sp =>
    new NpgsqlConnection(
        builder.Configuration.GetConnectionString("PostgresConnection")
    ));

var app = builder.Build();

// Activar CORS (antes de los MapGet)
app.UseCors("vue");
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Raíz: información de la API
app.MapGet("/", () => Results.Ok(new
{
    nombre = "ApiTienda",
    version = "1.0",
    estado = "en línea",
    documentacion = "/swagger"
})).ExcludeFromDescription();

// Health check
app.MapGet("/health", () => Results.Ok(new { status = "ok" }))
   .ExcludeFromDescription();

// GET TODOS
app.MapGet("/articulos", async (IDbConnection db) =>
{
    var sql = @"
        SELECT
            id,
            nombre_articulo AS NombreArticulo,
            costo,
            fecha_venta AS FechaVenta
        FROM articulos";

    var articulos = await db.QueryAsync<Articulo>(sql);

    return Results.Ok(articulos);
});


// GET POR ID
app.MapGet("/articulos/{id:int}", async (int id, IDbConnection db) =>
{
    var sql = @"
        SELECT
            id,
            nombre_articulo AS NombreArticulo,
            costo,
            fecha_venta AS FechaVenta
        FROM articulos
        WHERE id = @Id";

    var articulo = await db.QueryFirstOrDefaultAsync<Articulo>(
        sql,
        new { Id = id });

    return articulo is not null
        ? Results.Ok(articulo)
        : Results.NotFound();
});


// POST
app.MapPost("/articulos", async (Articulo articulo, IDbConnection db) =>
{
    var sql = @"
        INSERT INTO articulos
        (
            nombre_articulo,
            costo,
            fecha_venta
        )
        VALUES
        (
            @NombreArticulo,
            @Costo,
            @FechaVenta
        )
        RETURNING id";

    var id = await db.ExecuteScalarAsync<int>(
        sql,
        articulo);

    articulo.Id = id;

    return Results.Created(
        $"/articulos/{id}",
        articulo);
});


// PUT
app.MapPut("/articulos/{id:int}",
async (int id, Articulo articulo, IDbConnection db) =>
{
    var sql = @"
        UPDATE articulos
        SET
            nombre_articulo = @NombreArticulo,
            costo = @Costo,
            fecha_venta = @FechaVenta
        WHERE id = @Id";

    var filas = await db.ExecuteAsync(
        sql,
        new
        {
            Id = id,
            articulo.NombreArticulo,
            articulo.Costo,
            articulo.FechaVenta
        });

    return filas > 0
        ? Results.NoContent()
        : Results.NotFound();
});


// DELETE
app.MapDelete("/articulos/{id:int}",
async (int id, IDbConnection db) =>
{
    var sql = "DELETE FROM articulos WHERE id = @Id";

    var filas = await db.ExecuteAsync(
        sql,
        new { Id = id });

    return filas > 0
        ? Results.NoContent()
        : Results.NotFound();
});

app.Run();