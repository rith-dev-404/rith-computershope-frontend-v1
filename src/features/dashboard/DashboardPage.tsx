import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listBrands } from '@/api/brands';
import { listColors } from '@/api/colors';
import { listProductImports } from '@/api/imports';
import { listProducts } from '@/api/products';
import { listSaleDetails } from '@/api/saleDetails';
import { listSales } from '@/api/sales';
import { useAuth } from '@/auth/AuthContext';
import { usePermissions } from '@/auth/permissions';
import {
  ClockIcon,
  ImportIcon,
  PackageIcon,
  PaletteIcon,
  PlusIcon,
  ReceiptIcon,
  RefreshIcon,
  TagIcon,
} from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { ProductThumb } from '@/components/ProductThumb';
import { Button } from '@/components/ui/Button';
import { Alert, Badge, EmptyState } from '@/components/ui/Feedback';
import type { BadgeTone } from '@/components/ui/Feedback';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDateTime, formatNumber, toNumber } from '@/lib/format';
import type { Product, ProductImport, Sale, SaleDetail } from '@/types';

interface DashboardSnapshot {
  products: Product[];
  productTotal: number;
  brandTotal: number;
  colorTotal: number;
  imports: ProductImport[];
  importTotal: number;
  sales: Sale[];
  saleTotal: number;
  saleRevenue: number;
}

const LOW_STOCK_THRESHOLD = 5;

function stockTone(units: number): BadgeTone {
  if (units <= 0) return 'danger';
  if (units <= LOW_STOCK_THRESHOLD) return 'warning';
  return 'success';
}

function StatCard({
  label,
  value,
  caption,
  icon,
  tone,
  loading,
}: {
  label: string;
  value: number;
  caption: string;
  icon: React.ReactNode;
  tone: 'indigo' | 'violet' | 'emerald' | 'amber';
  loading: boolean;
}) {
  return (
    <article className="stat-card">
      <span className={cn('stat-card__icon', `stat-card__icon--${tone}`)}>{icon}</span>
      <div className="stat-card__body">
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{loading ? '—' : formatNumber(value)}</p>
        <p className="stat-card__caption">{caption}</p>
      </div>
    </article>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { canViewImports, canWriteCatalog, canViewReports } = usePermissions();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.allSettled([
      listProducts({ page: 1, limit: 50 }),
      listBrands({ page: 1, limit: 1 }),
      listColors({ page: 1, limit: 1 }),
      canViewImports
        ? listProductImports({ page: 1, limit: 5 })
        : Promise.resolve(null),
      listSales({ page: 1, limit: 5 }),
      listSaleDetails({ page: 1, limit: 200 }),
    ]).then(
      ([
        productsResult,
        brandsResult,
        colorsResult,
        importsResult,
        salesResult,
        saleDetailsResult,
      ]) => {
      if (cancelled) return;

      if (productsResult.status === 'rejected') {
        setError(getErrorMessage(productsResult.reason));
        setSnapshot(null);
        setLoading(false);
        return;
      }

        const productPage = productsResult.value;
        const saleDetails: SaleDetail[] =
          saleDetailsResult.status === 'fulfilled' ? saleDetailsResult.value.list : [];
        setSnapshot({
          products: productPage.list,
          productTotal: productPage.pagination.totalElements,
          brandTotal:
            brandsResult.status === 'fulfilled' ? brandsResult.value.pagination.totalElements : 0,
          colorTotal:
            colorsResult.status === 'fulfilled' ? colorsResult.value.pagination.totalElements : 0,
          imports:
            importsResult.status === 'fulfilled' && importsResult.value
              ? importsResult.value.list
              : [],
          importTotal:
            importsResult.status === 'fulfilled' && importsResult.value
              ? importsResult.value.pagination.totalElements
              : 0,
          sales: salesResult.status === 'fulfilled' ? salesResult.value.list : [],
          saleTotal:
            salesResult.status === 'fulfilled' ? salesResult.value.pagination.totalElements : 0,
          saleRevenue: saleDetails.reduce((sum, line) => sum + toNumber(line.amount), 0),
        });
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [reloadKey, canViewImports]);

  const lowStock = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.products]
      .filter((product) => toNumber(product.availableUnit) <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => toNumber(a.availableUnit) - toNumber(b.availableUnit))
      .slice(0, 5);
  }, [snapshot]);

  const preview = snapshot?.products.slice(0, 4) ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${user?.username ?? 'Rith'}`}
        subtitle={
          canViewImports
            ? 'A live snapshot of your catalog, stock levels, imports and recent sales.'
            : 'A live snapshot of your catalog, stock levels and recent sales.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<RefreshIcon size={15} />}
              onClick={() => setReloadKey((key) => key + 1)}
              loading={loading}
            >
              Refresh
            </Button>
            {canWriteCatalog && (
              <Link to="/products">
                <Button icon={<PlusIcon size={16} />}>Add product</Button>
              </Link>
            )}
          </>
        }
      />

      {error && (
        <Alert
          tone="danger"
          title="Cannot reach the API"
          action={
            <Button size="sm" variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <div className="stats-grid">
        <StatCard
          label="Products"
          value={snapshot?.productTotal ?? 0}
          caption="Items in the catalog"
          icon={<PackageIcon size={20} />}
          tone="indigo"
          loading={loading}
        />
        <StatCard
          label="Brands"
          value={snapshot?.brandTotal ?? 0}
          caption="Manufacturers tracked"
          icon={<TagIcon size={20} />}
          tone="violet"
          loading={loading}
        />
        <StatCard
          label="Colors"
          value={snapshot?.colorTotal ?? 0}
          caption="Palette entries"
          icon={<PaletteIcon size={20} />}
          tone="emerald"
          loading={loading}
        />
        {canViewImports ? (
          <StatCard
            label="Import records"
            value={snapshot?.importTotal ?? 0}
            caption="Supplier shipments logged"
            icon={<ImportIcon size={20} />}
            tone="amber"
            loading={loading}
          />
        ) : (
          <StatCard
            label="Sales"
            value={snapshot?.saleTotal ?? 0}
            caption="Transactions recorded"
            icon={<ReceiptIcon size={20} />}
            tone="amber"
            loading={loading}
          />
        )}
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card__header">
            <div className="card__header-text">
              <h2 className="card__title">Low stock</h2>
              <p className="card__subtitle">
                Products with {LOW_STOCK_THRESHOLD} units or fewer, based on the latest product page.
              </p>
            </div>
            <Badge tone={lowStock.length > 0 ? 'warning' : 'success'}>
              {loading ? '…' : `${formatNumber(lowStock.length)} flagged`}
            </Badge>
          </div>

          <div className="card__body">
            {loading && (
              <div className="card__loading">
                <Spinner size={22} />
                <span>Loading stock levels…</span>
              </div>
            )}

            {!loading && lowStock.length === 0 && (
              <EmptyState
                icon={<PackageIcon size={22} />}
                title="Stock looks healthy"
                description="No products are at or below the low-stock threshold right now."
              />
            )}

            {!loading && lowStock.length > 0 && (
              <div className="list">
                {lowStock.map((product) => {
                  const units = toNumber(product.availableUnit);
                  return (
                    <div className="list-row" key={product.id}>
                      <ProductThumb src={product.imagePath} alt={product.name} size="sm" />
                      <div className="list-row__main">
                        <strong>{product.name}</strong>
                        <span>
                          {product.model?.name ?? 'No model'}
                          {product.model?.brand?.name ? ` · ${product.model.brand.name}` : ''}
                        </span>
                      </div>
                      <Badge tone={stockTone(units)}>{formatNumber(units)} left</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {canViewImports && (
        <section className="card">
          <div className="card__header">
            <div className="card__header-text">
              <h2 className="card__title">Recent imports</h2>
              <p className="card__subtitle">The five latest stock records from suppliers.</p>
            </div>
            <Link className="text-link" to="/imports">
              View all
            </Link>
          </div>

          <div className="card__body">
            {loading && (
              <div className="card__loading">
                <Spinner size={22} />
                <span>Loading imports…</span>
              </div>
            )}

            {!loading && snapshot && snapshot.imports.length === 0 && (
              <EmptyState
                icon={<ImportIcon size={22} />}
                title="No imports recorded"
                description="Log a supplier shipment to start building the stock history."
              />
            )}

            {!loading && snapshot && snapshot.imports.length > 0 && (
              <div className="list">
                {snapshot.imports.map((record) => (
                  <div className="list-row" key={record.id}>
                    <span className="list-row__icon">
                      <ClockIcon size={17} />
                    </span>
                    <div className="list-row__main">
                      <strong>{record.product?.name ?? `Product #${record.id}`}</strong>
                      <span>{formatDateTime(record.dateImport)}</span>
                    </div>
                    <div className="list-row__value">
                      <strong>{formatNumber(toNumber(record.importUnit))} units</strong>
                      <span>
                        {formatCurrency(
                          toNumber(record.importUnit) * toNumber(record.pricePerUnit),
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
        )}

        <section className="card">
          <div className="card__header">
            <div className="card__header-text">
              <h2 className="card__title">Recent sales</h2>
              <p className="card__subtitle">
                Completed transactions · {formatCurrency(snapshot?.saleRevenue ?? 0)} in recorded lines.
              </p>
            </div>
            <div className="card__toolbar-actions">
              <Link className="text-link" to="/sales">
                View sales
              </Link>
              {canViewReports && (
                <Link className="text-link" to="/reports">
                  Reports
                </Link>
              )}
            </div>
          </div>

          <div className="card__body">
            {loading && (
              <div className="card__loading">
                <Spinner size={22} />
                <span>Loading sales…</span>
              </div>
            )}

            {!loading && snapshot && snapshot.sales.length === 0 && (
              <EmptyState
                icon={<ReceiptIcon size={22} />}
                title="No sales recorded"
                description="Create a sale and add its line items to start tracking revenue."
              />
            )}

            {!loading && snapshot && snapshot.sales.length > 0 && (
              <div className="list">
                {snapshot.sales.map((sale) => (
                  <Link className="list-row" to="/sales" key={sale.id}>
                    <span className="list-row__icon">
                      <ReceiptIcon size={17} />
                    </span>
                    <div className="list-row__main">
                      <strong>Sale #{sale.id}</strong>
                      <span>{formatDateTime(sale.soldDate)}</span>
                    </div>
                    <Badge tone="neutral">View lines</Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card__header">
          <div className="card__header-text">
            <h2 className="card__title">Catalog preview</h2>
            <p className="card__subtitle">A quick look at the first products returned by the API.</p>
          </div>
          <Link className="text-link" to="/products">
            {canWriteCatalog ? 'Manage products' : 'View products'}
          </Link>
        </div>

        <div className="card__body">
          {loading && (
            <div className="card__loading">
              <Spinner size={22} />
              <span>Loading products…</span>
            </div>
          )}

          {!loading && preview.length === 0 && (
            <EmptyState
              icon={<PackageIcon size={24} />}
              title="Your catalog is empty"
              description={
                canWriteCatalog
                  ? 'Add a product to see it appear here.'
                  : 'No products have been added to the catalog yet.'
              }
              action={
                canWriteCatalog ? (
                  <Link to="/products">
                    <Button size="sm" icon={<PlusIcon size={15} />}>
                      Add product
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          )}

          {!loading && preview.length > 0 && (
            <div className="product-grid">
              {preview.map((product) => {
                const units = toNumber(product.availableUnit);
                return (
                  <Link className="product-card" to="/products" key={product.id}>
                    <div className="product-card__media">
                      <ProductThumb src={product.imagePath} alt={product.name} size="lg" />
                    </div>
                    <div className="product-card__body">
                      <strong className="product-card__name">{product.name}</strong>
                      <span className="product-card__model">
                        {product.model?.name ?? 'No model'}
                      </span>
                      <div className="product-card__meta">
                        <span className="product-card__price">
                          {formatCurrency(product.saleUnitPrice)}
                        </span>
                        <Badge tone={stockTone(units)}>{formatNumber(units)} left</Badge>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
