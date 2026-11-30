namespace ApiTienda.Models;

public class Articulo
{
    public int Id { get; set; }

    public string NombreArticulo { get; set; } = string.Empty;

    public decimal Costo { get; set; }

    public DateTime FechaVenta { get; set; }
}